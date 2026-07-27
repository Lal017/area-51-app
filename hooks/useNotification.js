import useUser from "./useUser";
import * as Notifications from "expo-notifications";
import { addNotificationReceivedListener, addNotificationResponseReceivedListener, useLastNotificationResponse } from "expo-notifications";
import { useApp } from "./useApp"
import { useEffect, useRef } from "react";
import { handleNotifUpdateVehicle } from "../services/notificationService";
import { handleNotifUpdateTowRequest } from "../services/towService";
import { router } from "expo-router";

// handles push notifications across the app

const useNotification = () =>
{
    const {
        client, userId, setNewInvoice, setNewEstimate, setCustomNotification,
        setTowRequest, setVehicles, setVehiclePickup, setRefreshPrompt
    } = useApp();

    // notification hooks
    const notificationListener = useRef();
    const responseListener = useRef();
    const lastNotificationResponse = useLastNotificationResponse();

    // custom hooks
    const { initUser } = useUser();
    
    // triggered when a user opens the app by tapping on a notification
    useEffect(() => {
        if (!lastNotificationResponse) return;

        const actionIdentifier = lastNotificationResponse.actionIdentifier;

        // DEFAULT_ACTION_IDENTIFIER means the user actually tapped on the notification
        if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
            const type = lastNotificationResponse.notification.request.content.data.type;
            switch (type) {
                case 'NEW_INVOICE':
                    setNewInvoice(true);
                    router.push('(profile)');
                    break;
                case 'NEW_ESTIMATE':
                    setNewEstimate(true);
                    router.push('(profile)');
                    break;
                case 'VEHICLE_PICKUP':
                    router.push('(profile)');
                    break;
                case 'CUSTOM_NOTIFICATION':
                    setCustomNotification(lastNotificationResponse.notification.request.content);
                    break;
            }
        }
    }, [lastNotificationResponse]);

    // Listeners for push notifications
    useEffect(() => {
        // delay listener setup until client and userId is ready
        if(!client || !userId) return;

        // triggered when the notification is actually received. foreground and background
        notificationListener.current = addNotificationReceivedListener(async (notification) => {
            const { type } = notification.request.content.data;

            try {
                switch (type) {
                    case 'TOW_RESPONSE':
                        await handleNotifUpdateTowRequest(client, userId, setTowRequest);
                        break;
                    case 'NEW_INVOICE':
                        setNewInvoice(true);
                        break;
                    case 'NEW_ESTIMATE':
                        setNewEstimate(true);
                        break;
                    case 'VEHICLE_PICKUP':
                        await handleNotifUpdateVehicle(client, userId, setVehicles);
                        setVehiclePickup(prev => !prev);
                        break;
                    case 'DRIVER_ACCOUNT':
                        setRefreshPrompt(true);
                        await initUser();
                        break;
                    case 'CUSTOM_NOTIFICATION':
                        await setCustomNotification(notification.request.content);
                        break;
                }
            } catch (error) {
                console.error(error);
            }
        });

        // triggered when the user taps on the notification
        responseListener.current = addNotificationResponseReceivedListener(response => {
            const { type } = response.notification.request.content.data;

            switch (type) {
                case 'TOW_RESPONSE':
                    router.push('(tabs)');
                    break;
                case 'NEW_INVOICE':
                    router.push('(profile)');
                    break;
                case 'NEW_ESTIMATE':
                    router.push('(profile)');
                    break;
                case 'VEHICLE_PICKUP':
                    router.push('(profile)');
                    break;
            }
        });

        return () => {
            notificationListener.current && notificationListener.current.remove();
            responseListener.current && responseListener.current.remove();
        };
    }, [client, userId]);
};

export default useNotification;