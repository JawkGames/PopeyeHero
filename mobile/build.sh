#!/usr/bin/env bash
# Offline Android build. Requires JDK 17+, zip, ImageMagick, Android platform 35
# and Build Tools 35.0.0. Set ANDROID_HOME to the SDK root.
# Optional release signing: export RELEASE_STORE, RELEASE_ALIAS,
# RELEASE_STORE_PASSWORD and RELEASE_KEY_PASSWORD. Keep the keystore outside git.
set -euo pipefail

mobile="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(dirname "$mobile")"
www="$root/www"
icon="${APP_ICON:-$www/art/app.png}"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/tmp/sdk}}"
tools="${BUILD_TOOLS_DIR:-$sdk/build-tools/35.0.0}"
platform="${ANDROID_JAR:-$sdk/platforms/android-35/android.jar}"
if [[ ! -e "$tools/aapt2" && -e "$sdk/android-15/aapt2" ]]; then tools="$sdk/android-15"; fi
if [[ ! -e "$platform" && -e "$sdk/platform/android-35/android.jar" ]]; then platform="$sdk/platform/android-35/android.jar"; fi
for f in "$www/index.html" "$icon" "$platform" "$tools/aapt2" "$tools/d8" "$tools/zipalign" "$tools/apksigner"; do
  if [[ ! -f "$f" ]]; then echo "Missing input: $f" >&2; exit 1; fi
done
if [[ -n "${RELEASE_STORE:-}" ]]; then
  : "${RELEASE_ALIAS:?Missing key alias}"
  : "${RELEASE_STORE_PASSWORD:?Missing store password}"
  : "${RELEASE_KEY_PASSWORD:?Missing key password}"
  sign=(--ks "$RELEASE_STORE" --ks-key-alias "$RELEASE_ALIAS" --ks-pass env:RELEASE_STORE_PASSWORD --key-pass env:RELEASE_KEY_PASSWORD)
  mode=release
else
  store="${XDG_DATA_HOME:-$HOME/.local/share}/popeyehero/test.keystore"
  if [[ ! -f "$store" ]]; then
    (umask 077
     mkdir -p "$(dirname "$store")"
     keytool -genkeypair -keystore "$store" -alias androiddebugkey -keyalg RSA -keysize 2048 \
       -storepass android -keypass android -validity 10000 -dname "CN=Android Debug,O=Android,C=US")
  fi
  sign=(--ks "$store" --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android)
  mode=test
fi
build="$(mktemp -d)"
trap 'rm -rf "$build"' EXIT
cp -R "$mobile/res" "$build/res"
mkdir -p "$build/res/mipmap-xxxhdpi" "$build/classes" "$build/dex" "$root/dist"
if command -v magick >/dev/null; then image=magick; else image=convert; fi
"$image" "$icon" -resize '432x432^' -gravity center -extent 432x432 -strip "$build/res/mipmap-xxxhdpi/artwork.png"
"$image" "$icon" -resize '192x192^' -gravity center -extent 192x192 -strip "$build/res/mipmap-xxxhdpi/launcher.png"
"$tools/aapt2" compile --dir "$build/res" -o "$build/res.zip"
"$tools/aapt2" link -I "$platform" --manifest "$mobile/AndroidManifest.xml" \
  -A "$www" -0 ogg -0 glb -o "$build/game.apk" "$build/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options -bootclasspath "$platform" -encoding UTF-8 \
  -classpath "$platform" -d "$build/classes" "$mobile/src/com/jawk/popeyehero/MainActivity.java"
"$tools/d8" --min-api 26 --lib "$platform" --output "$build/dex" "$build/classes/com/jawk/popeyehero/"*.class
(cd "$build/dex" && zip -q -0 "$build/game.apk" classes.dex)
"$tools/zipalign" -f -p 4 "$build/game.apk" "$build/aligned.apk"
"$tools/apksigner" sign "${sign[@]}" --out "$build/final.apk" "$build/aligned.apk"
"$tools/apksigner" verify --verbose "$build/final.apk"
"$tools/zipalign" -c 4 "$build/final.apk"
cp "$build/final.apk" "$root/dist/PopeyeHero.apk"
echo "Signed ($mode): $root/dist/PopeyeHero.apk"
