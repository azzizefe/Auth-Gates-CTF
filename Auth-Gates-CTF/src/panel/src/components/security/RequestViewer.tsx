import React from 'react';
import { Tabs } from '../ui/Tabs';
import { HeaderTable } from './HeaderTable';
import { CodeBlock } from '../ui/CodeBlock';
import { Badge } from '../ui/Badge';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HttpRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body?: string;
}

interface RequestViewerProps {
  request: HttpRequest;
  response: HttpResponse;
  className?: string;
}

const RequestViewer = ({ request, response, className }: RequestViewerProps) => {
  const isError = response.status >= 400;

  const requestTabs = [
    {
      id: 'headers',
      label: 'Headers',
      content: <HeaderTable headers={request.headers} className="mt-4" />,
    },
    {
      id: 'body',
      label: 'Body',
      content: request.body ? (
        <CodeBlock code={request.body} language="json" className="mt-4" />
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-white/5 py-8 text-center text-[10px] uppercase tracking-widest text-slate-600">
          No payload detected
        </div>
      ),
    },
    {
      id: 'raw',
      label: 'Raw',
      content: (
        <CodeBlock 
          code={`${request.method} ${request.url} HTTP/1.1\n${Object.entries(request.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${request.body || ''}`} 
          className="mt-4" 
        />
      ),
    },
  ];

  const responseTabs = [
    {
      id: 'headers',
      label: 'Headers',
      content: <HeaderTable headers={response.headers} className="mt-4" />,
    },
    {
      id: 'body',
      label: 'Body',
      content: response.body ? (
        <CodeBlock code={response.body} language="json" className="mt-4" />
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-white/5 py-8 text-center text-[10px] uppercase tracking-widest text-slate-600">
          No response body
        </div>
      ),
    },
  ];

  return (
    <div className={cn('grid grid-cols-1 gap-6 lg:grid-cols-2', className)}>
      {/* Request Side */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center space-x-3">
          <Badge variant="info" className="bg-blue-600/20 text-blue-400 font-black">{request.method}</Badge>
          <div className="text-[10px] font-mono text-slate-500 truncate">{request.url}</div>
        </div>
        <div className="rounded-xl border border-white/5 bg-white/[0.01] p-1">
          <Tabs tabs={requestTabs} className="px-3" />
        </div>
      </div>

      {/* Response Side */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center space-x-3">
          <Badge 
            variant={isError ? 'danger' : 'success'} 
            className={cn('font-black', !isError && 'bg-green-600/20 text-green-400')}
          >
            {response.status}
          </Badge>
          <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">Response Data</div>
        </div>
        <div className="rounded-xl border border-white/5 bg-white/[0.01] p-1">
          <Tabs tabs={responseTabs} className="px-3" />
        </div>
      </div>
    </div>
  );
};

export { RequestViewer };
