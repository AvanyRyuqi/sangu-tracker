// Pasang kode native Android untuk fitur "Catat dari Notifikasi".
// Dipanggil otomatis oleh `npm run sync`, setelah `npx cap add android`.
// Aman dijalankan berulang kali.
const fs = require('fs');
const path = require('path');

if (!fs.existsSync('android')) {
  console.log('native-notif: folder android/ belum ada, dilewati. Jalankan "npx cap add android" dulu.');
  process.exit(0);
}

const main = path.join('android', 'app', 'src', 'main');
const javaDir = path.join(main, 'java', 'com', 'sangutracker', 'app');
fs.mkdirSync(javaDir, { recursive: true });
for (const f of ['MainActivity.java', 'NotifCapturePlugin.java', 'SanguListenerService.java', 'SmsReceiver.java', 'BackupFolderPlugin.java']) {
  fs.copyFileSync(path.join('native', 'android', f), path.join(javaDir, f));
}

const mf = path.join(main, 'AndroidManifest.xml');
let xml = fs.readFileSync(mf, 'utf8');
if (!xml.includes('</application>') || !xml.includes('</manifest>')) {
  console.error('native-notif: AndroidManifest.xml tidak dikenali');
  process.exit(1);
}
let changed = false;

if (!xml.includes('SanguListenerService')) {
  const svc = `
        <service
            android:name="com.sangutracker.app.SanguListenerService"
            android:label="SanguTracker"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    `;
  xml = xml.replace('</application>', svc + '</application>');
  changed = true;
}

if (!xml.includes('SmsReceiver')) {
  const rcv = `
        <receiver
            android:name="com.sangutracker.app.SmsReceiver"
            android:exported="true"
            android:permission="android.permission.BROADCAST_SMS">
            <intent-filter android:priority="999">
                <action android:name="android.provider.Telephony.SMS_RECEIVED" />
            </intent-filter>
        </receiver>
    `;
  xml = xml.replace('</application>', rcv + '</application>');
  changed = true;
}

if (!xml.includes('android.permission.RECEIVE_SMS')) {
  xml = xml.replace('</manifest>', '    <uses-permission android:name="android.permission.RECEIVE_SMS" />\n</manifest>');
  changed = true;
}

if (changed) {
  fs.writeFileSync(mf, xml);
  console.log('native-notif: AndroidManifest.xml diperbarui');
}
console.log('native-notif: OK');
