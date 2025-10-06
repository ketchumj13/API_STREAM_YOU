/**
 * StreamYou System Server
 * Express server for serving the app and handling system commands on Raspberry Pi
 */

import express from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const IS_RASPBERRY_PI = process.platform === 'linux' && process.arch === 'arm64';

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'dist')));

// CORS for development
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    platform: process.platform,
    arch: process.arch,
    isRaspberryPi: IS_RASPBERRY_PI,
    uptime: process.uptime()
  });
});

// System control endpoints
app.post('/api/system/launch-retropie', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.status(501).json({ error: 'System commands only available on Raspberry Pi' });
  }

  try {
    // Kill the kiosk mode and launch RetroPie
    const script = `
      killall chromium-browser 2>/dev/null || true
      sleep 1
      sudo systemctl stop streamyou.service 2>/dev/null || true
      emulationstation
    `;
    
    exec(script, (error) => {
      if (error) {
        console.error('Error launching RetroPie:', error);
      }
    });

    res.json({ success: true, message: 'Launching RetroPie...' });
  } catch (error) {
    console.error('Failed to launch RetroPie:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/system/launch-desktop', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.status(501).json({ error: 'System commands only available on Raspberry Pi' });
  }

  try {
    // Kill kiosk mode and start desktop session
    const script = `
      killall chromium-browser 2>/dev/null || true
      sleep 1
      sudo systemctl stop streamyou.service 2>/dev/null || true
      DISPLAY=:0 startlxde-pi &
    `;
    
    exec(script, (error) => {
      if (error) {
        console.error('Error launching desktop:', error);
      }
    });

    res.json({ success: true, message: 'Launching desktop mode...' });
  } catch (error) {
    console.error('Failed to launch desktop:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/system/return-to-streamyou', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.status(501).json({ error: 'System commands only available on Raspberry Pi' });
  }

  try {
    // Restart the StreamYou kiosk service
    const script = `
      killall emulationstation 2>/dev/null || true
      killall lxsession 2>/dev/null || true
      sleep 1
      sudo systemctl start streamyou.service
    `;
    
    exec(script, (error) => {
      if (error) {
        console.error('Error returning to StreamYou:', error);
      }
    });

    res.json({ success: true, message: 'Returning to StreamYou...' });
  } catch (error) {
    console.error('Failed to return to StreamYou:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/system/restart', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.status(501).json({ error: 'System commands only available on Raspberry Pi' });
  }

  try {
    res.json({ success: true, message: 'System restarting...' });
    
    // Delay the restart to allow response to be sent
    setTimeout(() => {
      exec('sudo reboot', (error) => {
        if (error) {
          console.error('Error restarting system:', error);
        }
      });
    }, 1000);
  } catch (error) {
    console.error('Failed to restart system:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/system/shutdown', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.status(501).json({ error: 'System commands only available on Raspberry Pi' });
  }

  try {
    res.json({ success: true, message: 'System shutting down...' });
    
    // Delay the shutdown to allow response to be sent
    setTimeout(() => {
      exec('sudo poweroff', (error) => {
        if (error) {
          console.error('Error shutting down system:', error);
        }
      });
    }, 1000);
  } catch (error) {
    console.error('Failed to shutdown system:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get system information
app.get('/api/system/info', async (req, res) => {
  if (!IS_RASPBERRY_PI) {
    return res.json({
      hostname: 'development',
      platform: process.platform,
      isRaspberryPi: false
    });
  }

  try {
    const { stdout: hostname } = await execAsync('hostname');
    const { stdout: uptime } = await execAsync('uptime -p');
    const { stdout: temp } = await execAsync('vcgencmd measure_temp').catch(() => ({ stdout: 'N/A' }));
    
    res.json({
      hostname: hostname.trim(),
      uptime: uptime.trim(),
      temperature: temp.trim().replace('temp=', ''),
      platform: 'Raspberry Pi',
      isRaspberryPi: true
    });
  } catch (error) {
    console.error('Failed to get system info:', error);
    res.status(500).json({ error: error.message });
  }
});

// Serve splash screen
app.get('/splash', (req, res) => {
  res.sendFile(path.join(__dirname, 'splash.html'));
});

// Serve main app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║                    STREAM YOU                         ║
║              System Server Running                    ║
╚═══════════════════════════════════════════════════════╝

  🌐 Local:    http://localhost:${PORT}
  🌐 Network:  http://0.0.0.0:${PORT}
  🎯 Splash:   http://localhost:${PORT}/splash
  🖥️  Platform: ${process.platform} (${process.arch})
  🔧 Raspberry Pi Mode: ${IS_RASPBERRY_PI ? 'ENABLED' : 'DISABLED'}

Press Ctrl+C to stop the server
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n🛑 Received SIGINT, shutting down gracefully...');
  process.exit(0);
});
