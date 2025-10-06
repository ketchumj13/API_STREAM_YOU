# Important: Chromium Package Name Change

## Update for Modern Raspberry Pi OS

### The Change

**Old (deprecated):** `chromium-browser`  
**New (current):** `chromium`

Starting with **Raspberry Pi OS Bookworm** (released 2023), the Chromium package name changed from `chromium-browser` to just `chromium`.

### What This Means

If you're on a **newer system** (Bookworm or later):
```bash
sudo apt install chromium        # ✅ This works
sudo apt install chromium-browser # ❌ Package not found
```

If you're on an **older system** (Bullseye or earlier):
```bash
sudo apt install chromium-browser # ✅ This works
sudo apt install chromium         # ❌ Package not found
```

### Our Solution

All StreamYou scripts now:

1. **Install `chromium` first** (for new systems)
2. **Auto-detect** which command is available: `chromium`, `chromium-browser`, `google-chrome`, or `chrome`
3. **Use the detected command** in all kiosk scripts

### How to Check Your System

```bash
# Check which package is available
apt-cache search chromium | grep "^chromium "

# Check which command works
which chromium
which chromium-browser

# Or use our detection script
./scripts/raspberry-pi/find-chromium.sh
```

### Manual Installation

If you need to install Chromium manually:

**Modern Raspberry Pi OS (Bookworm, 2023+):**
```bash
sudo apt update
sudo apt install chromium
```

**Older Raspberry Pi OS (Bullseye, 2021-2022):**
```bash
sudo apt update
sudo apt install chromium-browser
```

**Alternative (works on all systems):**
```bash
sudo apt install snapd
sudo snap install chromium
```

### Updated Files

All references updated in:
- ✅ `scripts/raspberry-pi/install-kiosk.sh` - Installs `chromium`
- ✅ `scripts/raspberry-pi/streamyou-kiosk-improved.sh` - Detects `chromium` first
- ✅ `scripts/raspberry-pi/find-chromium.sh` - Checks `chromium` first
- ✅ `scripts/raspberry-pi/check-autoboot.sh` - Looks for `chromium`
- ✅ `INSTALLATION_TROUBLESHOOTING.md` - Documents both package names
- ✅ `scripts/raspberry-pi/README.md` - Notes compatibility

### Why This Happened

The Raspberry Pi OS maintainers aligned the package name with Debian's naming convention. In Debian and most modern Linux distributions, the Chromium package is simply called `chromium`, not `chromium-browser`.

### Backward Compatibility

Our scripts maintain backward compatibility:
- Check for `chromium` command first
- Fall back to `chromium-browser` if found
- Also support `google-chrome` and `chrome`
- Works on all Raspberry Pi OS versions

### When You See Errors

**Error:** `chromium-browser: command not found`  
**Fix:** You're on a new system. Install `chromium` instead:
```bash
sudo apt install chromium
```

**Error:** `Unable to locate package chromium`  
**Fix:** You're on an old system. Install `chromium-browser` instead:
```bash
sudo apt install chromium-browser
```

### Version Check

```bash
# Check your Raspberry Pi OS version
cat /etc/os-release

# Bookworm (2023+) = use chromium
# Bullseye (2021-2022) = use chromium-browser
# Buster (2019-2021) = use chromium-browser
```

---

**Bottom Line:** All StreamYou scripts now install and use `chromium` by default (the modern package name), but automatically detect and work with `chromium-browser` on older systems. Everything is backward compatible! 🎉
