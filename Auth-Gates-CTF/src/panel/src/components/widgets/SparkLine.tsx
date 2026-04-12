import React from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SparkLineProps {
  data: number[];
  color?: string;
  height?: number;
  className?: string;
}

const SparkLine = ({
  data,
  color = '#3b82f6',
  height = 40,
  className,
}: SparkLineProps) => {
  const chartData = data.map((value, index) => ({ index, value }));

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={true}
          />
          <YAxis hide domain={['dataMin - 1', 'dataMax + 1']} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export { SparkLine };
