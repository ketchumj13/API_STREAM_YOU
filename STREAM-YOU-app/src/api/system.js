/**
 * System API Client
 * Frontend interface for system control commands
 */

class SystemAPI {
  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
    this.isRaspberryPi = false;
    this.checkPlatform();
  }

  async checkPlatform() {
    try {
      const response = await fetch(`${this.baseUrl}/api/health`);
      const data = await response.json();
      this.isRaspberryPi = data.isRaspberryPi;
      return data;
    } catch (error) {
      console.error('Failed to check platform:', error);
      return { isRaspberryPi: false };
    }
  }

  async launchRetroPie() {
    if (!this.isRaspberryPi) {
      console.warn('RetroPie launch only available on Raspberry Pi');
      return { success: false, error: 'Not running on Raspberry Pi' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/system/launch-retropie`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      console.error('Failed to launch RetroPie:', error);
      return { success: false, error: error.message };
    }
  }

  async launchDesktop() {
    if (!this.isRaspberryPi) {
      console.warn('Desktop mode launch only available on Raspberry Pi');
      return { success: false, error: 'Not running on Raspberry Pi' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/system/launch-desktop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      console.error('Failed to launch desktop:', error);
      return { success: false, error: error.message };
    }
  }

  async returnToStreamYou() {
    try {
      const response = await fetch(`${this.baseUrl}/api/system/return-to-streamyou`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      console.error('Failed to return to StreamYou:', error);
      return { success: false, error: error.message };
    }
  }

  async restart() {
    if (!this.isRaspberryPi) {
      console.warn('System restart only available on Raspberry Pi');
      return { success: false, error: 'Not running on Raspberry Pi' };
    }

    if (!confirm('Are you sure you want to restart the system?')) {
      return { success: false, error: 'Cancelled by user' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/system/restart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      console.error('Failed to restart system:', error);
      return { success: false, error: error.message };
    }
  }

  async shutdown() {
    if (!this.isRaspberryPi) {
      console.warn('System shutdown only available on Raspberry Pi');
      return { success: false, error: 'Not running on Raspberry Pi' };
    }

    if (!confirm('Are you sure you want to shutdown the system?')) {
      return { success: false, error: 'Cancelled by user' };
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/system/shutdown`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      return await response.json();
    } catch (error) {
      console.error('Failed to shutdown system:', error);
      return { success: false, error: error.message };
    }
  }

  async getSystemInfo() {
    try {
      const response = await fetch(`${this.baseUrl}/api/system/info`);
      return await response.json();
    } catch (error) {
      console.error('Failed to get system info:', error);
      return null;
    }
  }
}

// Export class and singleton instance
export { SystemAPI };
export const systemAPI = new SystemAPI();
