import React from 'react';
import { X, BookOpen } from 'lucide-react';

interface TheoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
  isLoading: boolean;
}

const TheoryModal: React.FC<TheoryModalProps> = ({ isOpen, onClose, title, content, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-2xl bg-white text-gray-900 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
            <div className="flex items-center space-x-3">
                <div className="p-2 bg-nexus-secondary/10 rounded-full">
                    <BookOpen className="w-5 h-5 text-nexus-secondary" />
                </div>
                <div>
                    <h2 className="text-lg font-bold font-display text-gray-800 tracking-wide uppercase">{title}</h2>
                    <p className="text-xs text-gray-500 font-mono">Simple Explanation</p>
                </div>
            </div>
            <button 
                onClick={onClose}
                className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500"
            >
                <X className="w-5 h-5" />
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
            {isLoading ? (
                <div className="flex flex-col items-center justify-center space-y-4 py-10">
                    <div className="w-8 h-8 border-4 border-nexus-secondary border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm font-mono text-gray-500">Writing lesson plan...</p>
                </div>
            ) : (
                <div className="prose prose-sm max-w-none">
                    <p className="text-lg leading-relaxed font-medium text-gray-700 whitespace-pre-line">
                        {content}
                    </p>
                </div>
            )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-gray-200 bg-gray-50 flex justify-end">
            <button 
                onClick={onClose}
                className="px-4 py-2 bg-gray-900 text-white text-sm font-bold rounded hover:bg-gray-700 transition-colors"
            >
                Got it!
            </button>
        </div>

      </div>
    </div>
  );
};

export default TheoryModal;