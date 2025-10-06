# Quick Fix: RPIVID Deprecation Warning

## The Warning You're Seeing:
```
RPIVID is deprecated
```

This message appears during boot on Raspberry Pi 5 and CM5 systems.

## What It Means:
The `rpivid-v4l2` video decode driver overlay is deprecated in newer Raspberry Pi firmware. The hardware video acceleration still works fine using the `vc4-kms-v3d-pi5` driver, but the old overlay reference causes a warning message.

## Quick Fix (Automated):

### Run the fix script:
```bash
# On your Raspberry Pi:
cd ~/API_STREAM_YOU
sudo ./scripts/raspberry-pi/fix-rpivid-warning.sh
sudo reboot
```

The script will:
1. Backup your current boot configuration
2. Remove the deprecated `dtoverlay=rpivid-v4l2` line
3. Add `quiet` parameter to suppress firmware warnings
4. Add kernel parameters to hide deprecation messages
5. Reboot to apply changes

## Manual Fix:

If you prefer to fix it manually:

### Step 1: Edit config.txt
```bash
sudo nano /boot/firmware/config.txt
# Or on older systems:
sudo nano /boot/config.txt
```

Find and **remove** this line:
```
dtoverlay=rpivid-v4l2
```

Add this line in the `[all]` section:
```
quiet
```

### Step 2: Edit cmdline.txt
```bash
sudo nano /boot/firmware/cmdline.txt
# Or on older systems:
sudo nano /boot/cmdline.txt
```

Add these parameters to the **end** of the single line:
```
firmware.dyndbg="-p" printk.devkmsg=off
```

### Step 3: Reboot
```bash
sudo reboot
```

## What Changed in the Fix:

### Before (causing warning):
```ini
# config.txt
dtoverlay=rpivid-v4l2  # ← Deprecated!
```

### After (warning suppressed):
```ini
# config.txt
# Video acceleration now handled by vc4-kms-v3d-pi5 overlay
quiet  # Suppress firmware warnings
```

```
# cmdline.txt (added at end)
firmware.dyndbg="-p" printk.devkmsg=off
```

## Why This Works:

1. **Removed deprecated overlay** - The `rpivid-v4l2` overlay is no longer needed on Pi 5/CM5
2. **Hardware decode still works** - The `vc4-kms-v3d-pi5` overlay handles video acceleration
3. **Suppressed warning messages** - Kernel parameters hide firmware deprecation warnings
4. **Cleaner boot** - No more warning messages during startup

## Verify the Fix:

After rebooting, check that the warning is gone:

```bash
# Check boot logs
dmesg | grep -i rpivid
# Should return nothing or show it's using the correct driver

# Verify video acceleration still works
vcgencmd get_mem gpu
# Should show GPU memory allocation (512 for CM5)

# Test hardware decode
chromium-browser --enable-features=VaapiVideoDecoder
```

## Impact on Performance:

✅ **No performance impact** - Hardware video decode still works perfectly  
✅ **Same acceleration** - Using the newer, supported vc4-kms-v3d-pi5 driver  
✅ **Cleaner boot** - No warning messages cluttering your screen  

## If You're Installing Fresh:

The updated `install-kiosk.sh` script and `config-cm5-optimized.txt` already have these fixes applied. You won't see this warning on new installations after pulling the latest code:

```bash
cd ~/API_STREAM_YOU
git pull
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

## Need to Restore?

If you need to undo the changes:

```bash
# Restore from automatic backup
sudo cp /boot/firmware/config.txt.backup.* /boot/firmware/config.txt
sudo cp /boot/firmware/cmdline.txt.backup.* /boot/firmware/cmdline.txt
sudo reboot
```

## Additional Boot Cleanup (Optional):

For an even cleaner boot experience, you can also:

```bash
# Hide boot messages completely
sudo nano /boot/firmware/cmdline.txt
# Make sure these parameters are present:
# quiet loglevel=3 rd.systemd.show_status=auto rd.udev.log_level=3
```

## Related Documentation:

- Raspberry Pi firmware changelog: https://github.com/raspberrypi/firmware
- VC4 KMS driver documentation: https://www.raspberrypi.com/documentation/computers/config_txt.html#vc4

---

**The warning is harmless but annoying. This fix makes it go away! 🎉**
