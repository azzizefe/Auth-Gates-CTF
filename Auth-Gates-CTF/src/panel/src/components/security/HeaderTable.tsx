import React from 'react';
import { Table } from '../ui/Table';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface HeaderTableProps {
  headers: Record<string, string>;
  className?: string;
}

const HeaderTable = ({ headers, className }: HeaderTableProps) => {
  const data = Object.entries(headers).map(([key, value]) => ({ key, value }));

  const columns = [
    {
      header: 'Header Name',
      accessor: (item: { key: string }) => (
        <span className="font-mono text-blue-400">{item.key}</span>
      ),
      className: 'w-1/3',
    },
    {
      header: 'Value',
      accessor: (item: { value: string }) => (
        <span className="font-mono text-slate-300 break-all">{item.value}</span>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      data={data}
      className={cn('border-0 bg-transparent', className)}
      headerClassName="bg-white/5 py-2"
      rowClassName="hover:bg-white/5"
    />
  );
};

export { HeaderTable };
