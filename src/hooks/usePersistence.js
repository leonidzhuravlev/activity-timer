import { useEffect, useState } from 'react';

export const usePersistence = (
    workStatus,
    setWorkStatus,
    effectiveStatus,
    setEffectiveStatus,
    workTimer,
    effectiveTimer,
    setHistory
) => {
    const [isHydrated, setIsHydrated] = useState(false);
    const { syncState: syncWorkTimer } = workTimer;
    const { syncState: syncEffectiveTimer } = effectiveTimer;

    // Load state from local storage on mount
    useEffect(() => {
        try {
            const savedHistory = localStorage.getItem('workHistory');
            if (savedHistory) {
                const parsedHistory = JSON.parse(savedHistory);
                if (Array.isArray(parsedHistory)) {
                    setHistory(parsedHistory);
                }
            }
        } catch (error) {
            console.error('Failed to load workHistory from localStorage:', error);
        }

        try {
            const savedState = localStorage.getItem('timerState');
            if (savedState) {
                const parsedState = JSON.parse(savedState);
                if (parsedState && typeof parsedState === 'object') {
                    const {
                        workStatus: savedWorkStatus,
                        effectiveStatus: savedEffectiveStatus,
                        workTime = 0,
                        effectiveTime = 0,
                        lastUpdated = Date.now(),
                        workRunning = false,
                        effectiveRunning = false
                    } = parsedState;

                    const safeWorkTime = Number.isFinite(workTime) && workTime >= 0 ? workTime : 0;
                    const safeEffectiveTime = Number.isFinite(effectiveTime) && effectiveTime >= 0 ? effectiveTime : 0;
                    const safeLastUpdated = Number.isFinite(lastUpdated) ? lastUpdated : Date.now();

                    if (savedWorkStatus === 'working' || savedWorkStatus === 'paused') {
                        const now = Date.now();
                        const elapsedSinceSave = Math.max(0, now - safeLastUpdated);
                        const drift = workRunning ? elapsedSinceSave : 0;
                        const effectiveDrift = effectiveRunning ? elapsedSinceSave : 0;

                        setWorkStatus(savedWorkStatus);
                        setEffectiveStatus(savedEffectiveStatus === 'active' ? 'active' : 'idle');

                        syncWorkTimer(safeWorkTime + drift, Boolean(workRunning));
                        syncEffectiveTimer(safeEffectiveTime + effectiveDrift, Boolean(effectiveRunning));
                    } else if (savedWorkStatus === 'finished') {
                        setWorkStatus('finished');
                        setEffectiveStatus('idle');

                        syncWorkTimer(safeWorkTime, false);
                        syncEffectiveTimer(safeEffectiveTime, false);
                    }
                }
            }
        } catch (error) {
            console.error('Failed to load timerState from localStorage:', error);
        } finally {
            setIsHydrated(true);
        }
    }, [setWorkStatus, setEffectiveStatus, setHistory, syncWorkTimer, syncEffectiveTimer]);

    // Save state to local storage whenever it changes
    useEffect(() => {
        if (!isHydrated) {
            return;
        }

        const stateToSave = {
            workStatus,
            effectiveStatus,
            workTime: workTimer.elapsedTime,
            effectiveTime: effectiveTimer.elapsedTime,
            lastUpdated: Date.now(),
            workRunning: workTimer.isRunning,
            effectiveRunning: effectiveTimer.isRunning
        };
        try {
            localStorage.setItem('timerState', JSON.stringify(stateToSave));
        } catch (error) {
            console.error('Failed to save timerState to localStorage:', error);
        }
    }, [isHydrated, workStatus, effectiveStatus, workTimer.elapsedTime, effectiveTimer.elapsedTime, workTimer.isRunning, effectiveTimer.isRunning]);

    const clearState = () => {
        localStorage.removeItem('timerState');
    };

    return { clearState };
};
