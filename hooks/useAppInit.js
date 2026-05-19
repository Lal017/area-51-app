import { useEffect } from "react";
import { useApp } from "./useApp"
import { generateClient } from "aws-amplify/api";
import { getPermissionsAsync } from "expo-notifications";
import { registerForPushNotifications } from '../services/notificationService';
import useUser from './useUser';
import AsyncStorage from '@react-native-async-storage/async-storage';

const useAppInit = (setPermissionScreen, setReady) => {
    const { setClient, setPushToken, setNewEstimate, setNewInvoice, setCustomNotification } = useApp();
    const { initUser } = useUser();

    // initialize data used for the app
    useEffect(() => {
        const initializeApp = async () =>
        {
            // get push token for notifications
            try {
                const genPushToken = await registerForPushNotifications();
                setPushToken(genPushToken);
            } catch (error) {
                setPermissionScreen(true);
                setReady(true);
                return;
            }

            try {
                // generate client
                const genClient = generateClient();
                setClient(genClient);

                // custom hook to initialize cognito info
                await initUser();

                // get local storage data
                const savedInvoice = await AsyncStorage.getItem('invoice');
                setNewInvoice(JSON.parse(savedInvoice));
                const savedEstimate = await AsyncStorage.getItem('estimate');
                setNewEstimate(JSON.parse(savedEstimate));
                const savedCustomNotif = await AsyncStorage.getItem('customNotification');
                setCustomNotification(JSON.parse(savedCustomNotif));
            } catch (error) {
                console.error('Error initializing app:', error);
            }
        };

        initializeApp();
    }, []);
};

export default useAppInit;