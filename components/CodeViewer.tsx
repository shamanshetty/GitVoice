import React from 'react';

interface CodeViewerProps {
  code: string;
  fileName: string;
}

const CodeViewer: React.FC<CodeViewerProps> = ({ code, fileName }) => {
  return (
    <div className="h-full flex flex-col bg-[#0d1117] border-r border-gray-700">
      <div className="px-4 py-3 border-b border-gray-700 bg-gray-850 flex items-center space-x-2">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-brand-orange" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
        </svg>
        <span className="text-sm font-mono text-gray-300 truncate">{fileName}</span>
      </div>
      <div className="flex-1 overflow-auto p-4 font-mono text-sm relative group">
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
           <span className="text-xs text-gray-400 bg-gray-800 px-2 py-1 rounded border border-gray-700">Read Only</span>
        </div>
        <pre className="text-gray-300">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

export default CodeViewer;