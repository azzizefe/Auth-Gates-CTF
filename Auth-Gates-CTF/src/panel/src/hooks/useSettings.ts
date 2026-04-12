import { useState, useEffect } from 'react';
import i18n from '../i18n';

interface Settings {
    theme: 'dark' | 'light' | 'amoled';
    language: 'en' | 'tr';
    defaultTimeout: number;
    showAnimations: boolean;
    wsUrl: string;
    apiUrl: string;
}

const DEFAULT_SETTINGS: Settings = {
    theme: 'dark',
    language: 'tr',
    defaultTimeout: 5000,
    showAnimations: true,
    wsUrl: 'ws://localhost:3001/ws',
    apiUrl: 'http://localhost:3001',
};

export const useSettings = () => {
    const [settings, setSettings] = useState<Settings>(() => {
        const stored = localStorage.getItem('auth-gates-settings');
        return stored ? { ...DEFAULT_SETTINGS, ...JSON.parse(stored) } : DEFAULT_SETTINGS;
    });

    useEffect(() => {
        localStorage.setItem('auth-gates-settings', JSON.stringify(settings));
        
        // Apply theme to document
        if (settings.theme === 'amoled') {
            document.documentElement.classList.add('amoled');
        } else {
            document.documentElement.classList.remove('amoled');
        }

        // Apply language to i18n
        if (i18n.language !== settings.language) {
            i18n.changeLanguage(settings.language);
        }
    }, [settings]);

    const updateSettings = (newSettings: Partial<Settings>) => {
        setSettings(prev => ({ ...prev, ...newSettings }));
    };

    const resetSettings = () => {
        setSettings(DEFAULT_SETTINGS);
    };

    return { settings, updateSettings, resetSettings };
};
