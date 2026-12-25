// 打 debug APK：本机没设全局 JAVA_HOME，这里补上 JDK 21（Capacitor 8 要求）
import { spawnSync } from 'node:child_process';

const JAVA_HOME = process.env.JAVA_HOME || 'C:/Users/zzd/tools/jdk21';

const r = spawnSync('cmd', ['/c', 'gradlew', 'assembleDebug'], {
  cwd: 'android',
  stdio: 'inherit',
  env: { ...process.env, JAVA_HOME },
});

process.exit(r.status ?? 1);
