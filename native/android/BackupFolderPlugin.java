package com.sangutracker.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Menulis / membaca file backup di folder pilihan pengguna lewat Storage Access Framework.
 * Folder bisa di penyimpanan HP atau di Google Drive. Izin folder disimpan permanen,
 * jadi backup otomatis tidak perlu bertanya lagi. Nama JS: Capacitor.Plugins.BackupFolder
 */
@CapacitorPlugin(name = "BackupFolder")
public class BackupFolderPlugin extends Plugin {
    private static final String PREFS = "sangu_backup";
    private static final String K_TREE = "tree";

    private SharedPreferences sp() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private Uri tree() {
        String s = sp().getString(K_TREE, null);
        return s == null ? null : Uri.parse(s);
    }

    private ContentResolver cr() {
        return getContext().getContentResolver();
    }

    private static String label(Uri u) {
        String seg = u.getLastPathSegment();
        return seg == null ? u.toString() : Uri.decode(seg);
    }

    @PluginMethod
    public void pick(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
        startActivityForResult(call, i, "pickResult");
    }

    @ActivityCallback
    private void pickResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK
                || result.getData() == null || result.getData().getData() == null) {
            call.reject("Dibatalkan");
            return;
        }
        Uri u = result.getData().getData();
        try {
            cr().takePersistableUriPermission(u,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        } catch (Exception e) {
            call.reject("Gagal menyimpan izin folder");
            return;
        }
        sp().edit().putString(K_TREE, u.toString()).apply();
        JSObject r = new JSObject();
        r.put("folder", label(u));
        call.resolve(r);
    }

    @PluginMethod
    public void status(PluginCall call) {
        boolean ok = false;
        Uri t = tree();
        if (t != null) {
            for (UriPermission p : cr().getPersistedUriPermissions()) {
                if (p.getUri().equals(t) && p.isWritePermission()) {
                    ok = true;
                    break;
                }
            }
        }
        JSObject r = new JSObject();
        r.put("ok", ok);
        r.put("folder", ok ? label(t) : "");
        call.resolve(r);
    }

    private Uri docUri(Uri t, String id) {
        return DocumentsContract.buildDocumentUriUsingTree(t, id);
    }

    private JSArray children(Uri t) throws Exception {
        JSArray arr = new JSArray();
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
        Cursor c = cr().query(kids, new String[]{
                DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
        if (c == null) return arr;
        try {
            while (c.moveToNext()) {
                String name = c.getString(1);
                if (name != null && name.endsWith(".sgb")) {
                    JSObject o = new JSObject();
                    o.put("id", c.getString(0));
                    o.put("name", name);
                    arr.put(o);
                }
            }
        } finally {
            c.close();
        }
        return arr;
    }

    @PluginMethod
    public void list(PluginCall call) {
        Uri t = tree();
        if (t == null) {
            call.reject("Folder belum dipilih");
            return;
        }
        try {
            JSObject r = new JSObject();
            r.put("files", children(t));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Gagal membaca folder: " + e.getMessage());
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        Uri t = tree();
        String name = call.getString("name");
        String data = call.getString("data");
        if (t == null || name == null || data == null) {
            call.reject("Folder atau data belum lengkap");
            return;
        }
        try {
            // hapus file bernama sama dulu, supaya tidak menjadi "nama (1)"
            JSArray ex = children(t);
            for (int i = 0; i < ex.length(); i++) {
                if (name.equals(ex.getJSONObject(i).getString("name"))) {
                    DocumentsContract.deleteDocument(cr(), docUri(t, ex.getJSONObject(i).getString("id")));
                }
            }
            Uri parent = docUri(t, DocumentsContract.getTreeDocumentId(t));
            Uri doc = DocumentsContract.createDocument(cr(), parent, "application/octet-stream", name);
            if (doc == null) {
                call.reject("Gagal membuat file di folder");
                return;
            }
            OutputStream os = cr().openOutputStream(doc, "wt");
            if (os == null) {
                call.reject("Gagal membuka file untuk ditulis");
                return;
            }
            try {
                os.write(data.getBytes(StandardCharsets.UTF_8));
            } finally {
                os.close();
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menulis backup: " + e.getMessage());
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        Uri t = tree();
        String id = call.getString("id");
        if (t == null || id == null) {
            call.reject("Folder atau file belum lengkap");
            return;
        }
        try {
            InputStream in = cr().openInputStream(docUri(t, id));
            if (in == null) {
                call.reject("File tidak bisa dibuka");
                return;
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            try {
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) bos.write(buf, 0, n);
            } finally {
                in.close();
            }
            JSObject r = new JSObject();
            r.put("data", new String(bos.toByteArray(), StandardCharsets.UTF_8));
            call.resolve(r);
        } catch (Exception e) {
            call.reject("Gagal membaca backup: " + e.getMessage());
        }
    }

    @PluginMethod
    public void remove(PluginCall call) {
        Uri t = tree();
        String id = call.getString("id");
        if (t == null || id == null) {
            call.reject("Folder atau file belum lengkap");
            return;
        }
        try {
            DocumentsContract.deleteDocument(cr(), docUri(t, id));
            call.resolve();
        } catch (Exception e) {
            call.reject("Gagal menghapus: " + e.getMessage());
        }
    }
}
