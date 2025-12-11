import React from 'react';
import { Lock } from 'lucide-react';

const PlaceholderVisualizer: React.FC<{ name: string }> = ({ name }) => {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 space-y-4">
      <div className="p-6 rounded-full bg-nexus-panel border border-gray-800">
        <Lock className="w-12 h-12" />
      </div>
      <h2 className="text-xl font-display tracking-widest uppercase">Module Offline</h2>
      <p className="font-mono text-sm">{name} implementation pending authorization.</p>
    </div>
  );
};

export default PlaceholderVisualizer;
