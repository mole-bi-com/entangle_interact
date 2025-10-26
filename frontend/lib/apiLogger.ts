/**
 * API Call Logger
 * 모든 API 호출을 로깅하여 디버깅을 쉽게 함
 * localStorage에 저장하여 페이지 리다이렉트 후에도 로그 유지
 */

interface APILog {
  timestamp: string;
  method: string;
  url: string;
  status?: number;
  duration?: number;
  error?: string;
  response?: any;
}

class APILogger {
  private storageKey = 'debug_api_logs';
  private maxLogs = 100;
  private enabled = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_ENABLE_API_LOGGER === 'true';

  constructor() {
    // 디버그 로그 비활성화 (필요시 .env.local에서 NEXT_PUBLIC_ENABLE_API_LOGGER=true 설정)
  }

  log(entry: APILog) {
    if (!this.enabled) return; // 로깅 비활성화 시 조기 반환

    let logs = this.getLogs();
    logs.push(entry);

    // 최대 로그 수 제한
    if (logs.length > this.maxLogs) {
      logs = logs.slice(-this.maxLogs);
    }

    // localStorage에 저장
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(logs));
      } catch (e) {
        // Silent fail
      }
    }

    // Console에 포맷팅해서 출력
    const emoji = entry.error ? '❌' : '✅';
    const duration = entry.duration ? ` (${entry.duration}ms)` : '';
    const status = entry.status ? ` [${entry.status}]` : '';

    console.log(
      `${emoji} [API${status}]${duration} ${entry.method} ${entry.url}`,
      entry.error || entry.response || ''
    );
  }

  getLogs(): APILog[] {
    if (typeof window === 'undefined') return [];

    try {
      const saved = localStorage.getItem(this.storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.warn('Failed to load logs from localStorage:', e);
      return [];
    }
  }

  exportLogs() {
    return JSON.stringify(this.getLogs(), null, 2);
  }

  clearLogs() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.storageKey);
    }
    console.log('🗑️ [APILogger] All logs cleared');
  }

  downloadLogs() {
    const data = this.exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `api-logs-${new Date().toISOString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log('💾 [APILogger] Logs downloaded');
  }

  printLogs() {
    const logs = this.getLogs();
    console.table(logs);
    return logs;
  }
}

export const apiLogger = new APILogger();

// Global access for debugging (개발 환경에서만)
if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_ENABLE_API_LOGGER === 'true') {
  (window as any).apiLogger = apiLogger;
  console.log('🔧 [APILogger] Available commands:');
  console.log('  window.apiLogger.getLogs()      - View all logs');
  console.log('  window.apiLogger.printLogs()    - Print logs as table');
  console.log('  window.apiLogger.downloadLogs() - Download as JSON');
  console.log('  window.apiLogger.clearLogs()    - Clear all logs');
}
