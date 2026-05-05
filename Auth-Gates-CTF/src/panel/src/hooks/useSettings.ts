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
    wsUrl: `ws://${window.location.host}/ws`,
    apiUrl: `${window.location.protocol}//${window.location.host}`,
};

export const useSettings = () => {
    const [settings, setSettings] = useState<Settings>(() => {
        const stored = localStorage.getItem('auth-gates-settings');
        const parsed = stored ? JSON.parse(stored) : {};
        
        // Migrate/Force update URLs to use relative proxy if they are hardcoded to old ports
        if (!stored || parsed.apiUrl?.includes(':3001') || parsed.apiUrl?.includes(':8080')) {
            return { ...DEFAULT_SETTINGS, ...parsed, wsUrl: DEFAULT_SETTINGS.wsUrl, apiUrl: DEFAULT_SETTINGS.apiUrl };
        }
        
        return { ...DEFAULT_SETTINGS, ...parsed };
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
