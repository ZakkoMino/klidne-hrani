#!/usr/bin/env bash
# Sestaví podepsané APK z oficiálních balíčků Ubuntu/Debianu (bez Android Studia):
#   apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
# Podpis: KEYSTORE=/cesta/klic.jks KEYPASS=heslo bash android/build-apk.sh   (klíč nikdy neukládat do repozitáře)
set -euo pipefail
cd "$(dirname "$0")/.."
: "${KEYSTORE:?Nastavte KEYSTORE na soubor s podpisovým klíčem}" "${KEYPASS:?Nastavte KEYPASS}"
JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
B=build/apk; rm -rf "$B"; mkdir -p "$B/cls" "$B/assets" release
node scripts/build.mjs
cp dist/index.html "$B/assets/"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$JAR" -d "$B/cls" android/java/cz/dracimajak/hra/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/cls"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$B/assets" -I "$JAR" -F "$B/raw.apk"
(cd "$B" && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 "$B/raw.apk" "$B/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --key-pass env:KEYPASS --out release/draci-majak.apk "$B/aligned.apk"
rm -f release/*.idsig
apksigner verify --verbose --min-sdk-version 24 release/draci-majak.apk | grep -E "^Verif|scheme" 
ls -la release/draci-majak.apk
