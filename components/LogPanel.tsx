import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../types';

interface LogPanelProps {
  logs: LogEntry[];
}

const LogPanel: React.FC<LogPanelProps> = ({ logs }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="w-80 h-full bg-black/40 border-l border-gray-800 flex flex-col backdrop-blur-sm">
      <div className="p-3 border-b border-gray-800 bg-nexus-panel/50">
        <h3 className="font-mono text-xs text-gray-400 uppercase tracking-widest">System Logs</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 font-mono text-xs">
        {logs.length === 0 && <span className="text-gray-600 italic">Waiting for process...</span>}
        {logs.map((log) => (
          <div key={log.id} className="flex flex-col animate-fadeIn">
            <span className="text-[10px] text-gray-600 mb-0.5">[{log.timestamp}]</span>
            <span className={`
              ${log.type === 'success' ? 'text-nexus-success' : ''}
              ${log.type === 'process' ? 'text-nexus-accent' : ''}
              ${log.type === 'info' ? 'text-gray-300' : ''}
            `}>
              {'>'} {log.message}
            </span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default LogPanel;
