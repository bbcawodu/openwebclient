<div align="center">

# Target Device Installation Guide (Smart TV, Console & Mobile)

**Verified step-by-step sideloading and deployment instructions for LG webOS TV (`.ipk`), Samsung Tizen TV (`.wgt`), Hisense VIDAA, Xbox / PlayStation, and Mobile PWA**

[![LG webOS: ares-cli](https://img.shields.io/badge/LG%20webOS-ares--cli%20(.ipk)-A50034.svg)](#1-lg-webos-tv-ipk-sideloading)
[![Samsung Tizen: sdb + tizen](https://img.shields.io/badge/Samsung%20Tizen-sdb%20%2B%20tizen%20(.wgt)-1428A0.svg)](#2-samsung-tizen-tv-wgt-sideloading)
[![PWA: Mobile & Desktop](https://img.shields.io/badge/Desktop%20%26%20Mobile-HTTPS%20%2F%20PWA-0ea5e9.svg)](#4-desktop--mobile-web-pwa-install)

**Jump to:** &nbsp; [**← Repo Home**](../README.md) &nbsp;·&nbsp; [**📺 LG webOS →**](#1-lg-webos-tv-ipk-sideloading) &nbsp;·&nbsp; [**📺 Samsung Tizen →**](#2-samsung-tizen-tv-wgt-sideloading) &nbsp;·&nbsp; [**🎮 Consoles & VIDAA →**](#3-hisense-vidaa-xbox--playstation) &nbsp;·&nbsp; [**📱 Mobile & Desktop →**](#4-desktop--mobile-web-pwa-install) &nbsp;·&nbsp; [**🧪 Troubleshooting →**](#5-common-tv-sideloading-pitfalls)

</div>

> [!NOTE]
> **Plain-Language Key Terms:** **Sideloading** = installing an app package (`.ipk` on LG TVs, `.wgt` on Samsung TVs) directly from your laptop to your TV over your local Wi-Fi/Ethernet network via Developer Mode without waiting for public app store review · **Build-Once Packaging** = the exact same JavaScript bundle runs hosted over HTTPS (`desktop-web`, `mobile-web`) or packaged offline via `file://` (`tizen`, `webos`) with zero framework rewrite.

---

## Prerequisites (Build the Packaged Target Bundles)

The full multi-target TV packager lives in [`openwebclient/best-media-software-system-ever`](https://github.com/openwebclient/best-media-software-system-ever) (which composes `@openwebclient/*` components with OEM manifests):

```bash
git clone https://github.com/openwebclient/best-media-software-system-ever.git
cd best-media-software-system-ever
npm install

# Build packaged Tizen (.wgt staging) and LG webOS (.ipk staging) bundles
# Optionally point directly at your own Jellyfin server with --server
npm run package:tv -- --server https://jellyfin.example.com
```

This creates ready-to-sign staging directories:
- `dist/tv-packages/staging/webos/` (contains `appinfo.json` with `id: "org.openclient.media.webos"`, `index.html`, hashed JS, `openclient-config.js`)
- `dist/tv-packages/staging/tizen/` (contains `config.xml` with `packageId: "org.openclient.media.tizen"`, `index.html`, hashed JS, `openclient-config.js`)

---

## 1. LG webOS TV (`.ipk` Sideloading)

Verified against LG's official [webOS TV Developer documentation](https://webostv.developer.lge.com/develop/tools/cli-installation).

### Step 1A — Install the Official webOS CLI on Your Laptop

```bash
npm install -g @webos-tools/cli
ares -V
```

*(Older guides reference `@webosose/ares-cli`; `@webos-tools/cli` is the current official LG CLI package.)*

### Step 1B — Enable Developer Mode on the LG TV

1. Create a free account at `https://webostv.developer.lge.com/`.
2. On your LG TV, open the **LG Content Store** (or **Apps**), search for **Developer Mode**, and install it.
3. Open the **Developer Mode** app on the TV and sign in with your LG Developer account.
4. Toggle **Dev Mode Status** to **ON** — the TV will automatically reboot.
5. After reboot, reopen the **Developer Mode** app and toggle **Key Server** to **ON**.
6. Note the TV's **IP Address** (e.g., `192.168.1.42`) and the 6-character **Passphrase** displayed on screen.

### Step 1C — Register Your LG TV & Fetch the SSH Key

Ensure your laptop and LG TV are on the same local network, then register the TV:

```bash
ares-setup-device
```

Walk through the interactive prompts:
- Action: `add`
- Device name: `lg-tv`
- Device IP address: `<TV_IP>` (e.g., `192.168.1.42`)
- Device port: `9922`
- SSH user: `prisoner`
- Authentication: `key` (or fetch the key directly with `ares-novacom --device lg-tv --getkey` using the TV's on-screen Passphrase)
- Set as default device: `yes`

Verify the connection:

```bash
ares-device-info --device lg-tv
```

### Step 1D — Package, Install, Launch & Debug the `.ipk`

```bash
# 1. Build the official webOS .ipk archive from the staged target directory
ares-package dist/tv-packages/staging/webos -o dist/tv-packages

# 2. Sideload the .ipk onto your LG TV
ares-install --device lg-tv dist/tv-packages/org.openclient.media.webos_0.1.0_all.ipk

# 3. Launch the app on the TV screen
ares-launch --device lg-tv org.openclient.media.webos

# 4. (Optional) Open Chromium DevTools attached to the live TV WebView
ares-inspect --device lg-tv org.openclient.media.webos
```

> [!IMPORTANT]
> **LG Developer Mode Session Timer:** LG TVs automatically turn off Developer Mode and remove sideloaded apps after the countdown timer expires (typically 999 hours). Open the **Developer Mode** app on the TV periodically and press **Extend** before the timer hits `00:00:00`.

---

## 2. Samsung Tizen TV (`.wgt` Sideloading)

Verified against Samsung's official [Smart TV Developer documentation](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html).

### Step 2A — Install Tizen Studio + Samsung Certificate Extension

1. Download and install **Tizen Studio** (or Tizen Studio CLI) from `https://developer.tizen.org/development/tizen-studio/download`.
2. Open **Tizen Studio Package Manager** → **Main SDK** and install **TV Extensions**.
3. Switch to the **Extension SDK** tab and install **Samsung Certificate Extension** (required to sign `.wgt` packages for retail Samsung TVs).
4. Add Tizen tools to your `PATH` (typically `~/tizen-studio/tools` and `~/tizen-studio/tools/ide/bin`).

### Step 2B — Enable Developer Mode on the Samsung TV

1. On your Samsung TV, press the Home button and open **Smart Hub** → **Apps**.
2. Using your remote keypad (or on-screen number pad), enter **`12345`**.
3. In the **Developer mode** popup, switch **Developer mode** to **On**.
4. Enter your laptop's local **Host PC IP** address and select **OK**.
5. **Cold-reboot the TV** (hold the remote Power button until the TV restarts, or unplug power for 10 seconds).
6. Reopen **Apps** and confirm **Develop Mode** appears in red at the top of the screen.

### Step 2C — Connect via `sdb` and Create a Samsung Certificate Profile

1. Connect to the TV from your terminal:

```bash
sdb connect <TV_IP>
sdb devices
```

Confirm your TV appears as `<TV_IP>:26101   device   <TV_MODEL>`.

2. Open **Tizen Studio** → **Tools** → **Certificate Manager** → **+** → **Samsung** → **TV**:
   - Sign in with your Samsung Account to generate an **Author Certificate**.
   - Create a **Distributor Certificate** (Privilege: `Public`) and confirm your connected TV's **DUID** is listed automatically.
   - Save the profile name (e.g., `openclient-tv`).
3. In **Tizen Studio Device Manager**, right-click your connected TV and select **Permit to install applications**.

### Step 2D — Sign, Install & Launch the `.wgt`

```bash
# 1. Package & sign the staged Tizen directory into a retail-accepted .wgt
tizen package -t wgt -s openclient-tv -o dist/tv-packages -- dist/tv-packages/staging/tizen

# 2. Install the signed .wgt onto the connected Samsung TV
tizen install -n dist/tv-packages/org.openclient.media.tizen.wgt -t <TV_DEVICE_NAME>

# 3. Launch the app on the TV
tizen run -p org.openclient.media.tizen.app -t <TV_DEVICE_NAME>
```

Once installed, **OpenClient Media — Smart TV (Tizen)** appears in **Apps → My Apps** and supports full D-pad spatial navigation, safe-area overscan (`32px`), and `Shift+D` / `F2` DevTools.

---

## 3. Hisense VIDAA, Xbox & PlayStation

- **Hisense VIDAA (`targets/vidaa.json`):** Compose with `npm run build:all-targets` (`dist/targets/vidaa/`). Host over HTTPS on your LAN/CDN and register the URL inside the VIDAA Developer Portal / USB test launcher (`vidaa-devtools`).
- **Xbox Series X|S / One (`targets/xbox.json`):** Enable **Xbox Dev Mode** (via Microsoft Dev Mode Activation app), wrap the hosted HTTPS release URL in a minimal UWP WebView2 host (`package.appxmanifest` pointing to your HTTPS deployment), and deploy via the Xbox Device Portal (`https://<XBOX_IP>:11443`). Gamepad sticks/D-pad/A/B map automatically via `InputManager` + `SpatialDomNavigator`.
- **PlayStation 4 / 5 (`targets/playstation.json`):** Uses the same hosted HTTPS release URL inside the Sony SIE WebMAF/partner SDK shell with `gamepad` + `safeAreaInsetPx: 48` profile enabled automatically.

---

## 4. Desktop & Mobile Web (PWA Install)

Because `best-media-software-system-ever` ships a service worker (`sw.js`) and responsive mobile drawer layout (`layout="drawer"`):

- **Desktop Chrome / Edge / Brave:** Open the live HTTPS URL → click the **Install app** icon in the address bar.
- **iOS Safari:** Open the live HTTPS URL → tap **Share** → **Add to Home Screen**.
- **Android Chrome:** Open the live HTTPS URL → tap **⋮** → **Add to Home screen** / **Install app**.

---

## 5. Common TV Sideloading Pitfalls

- **`ares-install` fails with missing icon error:** Ensure `icon.png` (80×80) and `largeIcon.png` (130×130) exist in `staging/webos/` and match `appinfo.json` (`npm run package:tv` automatically includes them).
- **`tizen install` fails with `CERT_NOT_MATCHED` or `-12`:** Re-run **Permit to install applications** in Tizen Device Manager and verify the Distributor Certificate contains the exact TV **DUID**.
- **TV cannot reach your local Jellyfin server:** Use your server's LAN IP (`http://192.168.1.x:8096`) or HTTPS domain — never `localhost` (on a TV, `localhost` points to the TV itself!). Ensure Jellyfin allows CORS/remote connections in Dashboard → Networking.

---

### Where to Go Next

You now have complete instructions to install OpenClient Media on LG webOS, Samsung Tizen, consoles, and mobile devices.

- **← Previous:** [Shared Browser Client Components Home](../README.md)
- **Next →** [Media App Composer & TV Packager (`best-media-software-system-ever`)](https://github.com/openwebclient/best-media-software-system-ever)
- **Architecture:** [System Architecture Overview](./architecture.md)
