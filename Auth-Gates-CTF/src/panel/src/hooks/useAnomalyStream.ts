import { useState, useEffect, useRef } from 'react';

export interface AnomalyEvent {
    timestamp: number;
    metric: string;
    value: number;
    score: number;
    severity: 'Normal' | 'Warning' | 'Critical';
    message?: string;
}

export const useAnomalyStream = (wsUrl: string, onMessage?: (msg: any) => void) => {
    const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
    const [status, setStatus] = useState<'connected' | 'reconnecting' | 'disconnected'>('disconnected');
    const reconnectCount = useRef(0);
    const onMessageRef = useRef(onMessage);
    useEffect(() => {
        onMessageRef.current = onMessage;
    }, [onMessage]);

    useEffect(() => {
        let ws: WebSocket;
        let reconnectTimeout: any;

        const connect = () => {
            console.log(`[WS] Attempting connection to ${wsUrl} (Attempt ${reconnectCount.current + 1})...`);
            setStatus('reconnecting');
            ws = new WebSocket(wsUrl);

            ws.onopen = () => {
                console.log("[WS] Connected successfully.");
                setStatus('connected');
                reconnectCount.current = 0; // Reset on success
            };

            ws.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data);
                    
                    // Specific handling for Anomaly types as they are stateful for UI
                    if (msg.type === 'Anomaly') {
                        const data = msg.data;
                        const newAnomaly: AnomalyEvent = {
                            timestamp: data.timestamp * 1000, 
                            metric: data.metric,
                            value: data.value,
                            score: data.score,
                            severity: data.severity,
                            message: `Anomaly in ${data.metric}: ${data.value.toFixed(2)} (Sigma: ${data.score.toFixed(2)})`
                        };
                        setAnomalies(prev => [newAnomaly, ...prev].slice(0, 50));
                    }

                    // Generic callback for App.tsx to handle Logs/Updates
                    if (onMessageRef.current) {
                        onMessageRef.current(msg);
                    }
                } catch (e) {
                    // Fallback for raw messages
                    if (onMessageRef.current) onMessageRef.current({ type: 'Raw', data: event.data });
                }
            };

            ws.onclose = () => {
                const delay = Math.min(1000 * Math.pow(2, reconnectCount.current), 30000);
                console.warn(`[WS] Connection lost. Reconnecting in ${delay}ms...`);
                setStatus('disconnected');
                reconnectTimeout = setTimeout(() => {
                    reconnectCount.current += 1;
                    connect();
                }, delay);
            };

            ws.onerror = (err) => {
                console.error("WS Engine Stream Error:", err);
                ws.close();
            };
        };

        connect();

        return () => {
            if (ws) {
                ws.onclose = null; // Prevent reconnect loop on unmount
                ws.close();
            }
            if (reconnectTimeout) clearTimeout(reconnectTimeout);
        };
    }, [wsUrl]); // No longer depends on onMessage directly

    return { anomalies, status };
};
