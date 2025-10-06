# Quick Fix: Service Exit Code 1

## Your Error:
```
ExecStart=/usr/bin/node /opt/streamyou/server.js (code=exited, status=1/FAILURE)
```

## Most Likely Cause:
The application was not built properly. The `dist` folder is missing.

## Quick Fix Steps:

### 1. Run the Debug Script
```bash
sudo ./scripts/raspberry-pi/debug-service.sh
```

This will tell you exactly what's wrong.

### 2. If "dist directory NOT found":

```bash
cd /opt/streamyou

# Install ALL dependencies (including build tools)
npm install

# Build the application
npm run build

# Verify dist folder exists
ls -la dist/

# Restart the service
sudo systemctl restart streamyou

# Check status
sudo systemctl status streamyou
```

### 3. If still failing, view logs:

```bash
# View detailed error messages
sudo journalctl -u streamyou -n 50 --no-pager

# Or watch live logs
sudo journalctl -u streamyou -f
```

### 4. Manual test to see exact error:

```bash
cd /opt/streamyou
node server.js
```

Press Ctrl+C to stop, then fix the error shown and restart the service.

## Common Issues:

### Missing Dependencies
```bash
cd /opt/streamyou
npm install
sudo systemctl restart streamyou
```

### Wrong Node.js Version
```bash
node --version  # Should be v18+

# If too old:
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo bash -
sudo apt install -y nodejs
sudo systemctl restart streamyou
```

### Port 3000 in Use
```bash
sudo lsof -i :3000
# Kill the process using that port
```

### Permission Errors
```bash
sudo chown -R pi:pi /opt/streamyou
chmod -R 755 /opt/streamyou
sudo systemctl restart streamyou
```

## Re-run Installation

If all else fails, re-run the updated installation script:

```bash
cd ~/API_STREAM_YOU

# Pull latest fixes
git pull

# Re-run installation
sudo ./scripts/raspberry-pi/install-kiosk.sh
```

The script now properly builds the application before starting the service.

## What Was Fixed

The original installation script used `npm install --production` which skipped build tools (Vite), then tried to run `npm run build` which failed. This has been fixed to:

1. Install ALL dependencies (including Vite)
2. Build the application
3. Verify build succeeded
4. THEN remove devDependencies to save space

## Need More Help?

See the full troubleshooting guide: `INSTALLATION_TROUBLESHOOTING.md`
