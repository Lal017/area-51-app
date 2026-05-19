import AccountEdit from '../../src/screens/accountEdit';
import Modal from 'react-native-modal';
import useInitData from '../../hooks/useInitData';
import useNotification from '../../hooks/useNotification';
import useAppInit from '../../hooks/useAppInit';
import { ActionButton, Background, CustHeader, Loading } from "../../components/components";
import { AppProvider, useApp } from "../../hooks/useApp";
import { Styles } from '../../constants/styles';
import { handleGetUser, handleCreateUser, handleUpdateUser } from "../../services/userService";
import { getPermissionsAsync } from "expo-notifications";
import { Stack, router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View, Text, Linking } from 'react-native';

const TowDriverContent = () =>
{
    const {
        client,
        userId, identityId, access,
        pushToken,
        firstName, lastName, email, phoneNumber,
        isMissingAttr, setDriverId
    } = useApp();

    // load components when finished fetching data
    const [ ready, setReady ] = useState(false);
    const [ permissionScreen, setPermissionScreen ] = useState(false);
    const [ refreshing, setRefreshing ] = useState(false);

    // custom hooks
    const { initData } = useInitData();
    useNotification();                                               // initialize notification listeners
    useAppInit(setPermissionScreen, setReady);                       // initialize app (client, push token, user info, local storage)

    const onRefresh = async () =>
    {
        setRefreshing(true);
        try {
            const permission = await getPermissionsAsync();
            if (permission.granted) {
                setPermissionScreen(false);
                if (router.canDismiss()) router.dismissAll();
                router.replace('(tow)');
            }
        } catch (error) {
            console.error(error);
        }
        setRefreshing(false);
    };

    useEffect(() => {
        const handleGetRequests = async () =>
        {
            try {
                // custom hook to initialize data
                await initData();
            } catch (error) {
                console.error('ERROR, could not get user info:', error);
            }
        };

        if (client && userId) {
            handleGetRequests();
        }
    }, [client, userId]);

    // Send to database once all data has been generated and retrieved
    useEffect(() => {
        const handleRegisterUser = async () => {
            try {
                // check if user already has entry in database
                const user = await handleGetUser(client, userId);

                if (!user) {
                    await handleCreateUser(client, userId, identityId, pushToken, access, firstName, lastName, email, phoneNumber);
                } else {
                    // check if anything has changed
                    const isSame =
                        identityId === user.identityId &&
                        pushToken === user.pushToken &&
                        access === user.access &&
                        firstName === user.firstName &&
                        lastName === user.lastName &&
                        email === user.email &&
                        phoneNumber === user.phone;

                    if (!isSame) await handleUpdateUser(client, userId, identityId, pushToken, access, firstName, lastName, email, phoneNumber);
                }
            } catch (error) {
                console.error('ERROR, could not send info to database', error);
            }
        };

        const handleGetDriverId = async () =>
        {
            try {
                // set driverId
                const user = await handleGetUser(client, userId);
                setDriverId(user?.driverId);
            } catch (error) {
                console.error('ERROR, could not get driverId from database:', error);
            }
        };

        if (client && userId) { setReady(true); }
        if (client && userId && identityId && pushToken && access && firstName && lastName && email && phoneNumber) {
            handleRegisterUser();
            handleGetDriverId(client, userId);
        }

    }, [client, userId, identityId, pushToken, phoneNumber, firstName, lastName, email, access]);

    return(
        <>
        { ready ? (
            <Stack
                screenOptions={{
                    headerShown: true
                }}
            >
                <Stack.Screen name="index" options={{title: 'Console', header: () => <CustHeader title='Console'/>}}/>
                <Stack.Screen name="(settings)" options={{headerShown: false}}/>
                <Stack.Screen name="(requests)" options={{headerShown: false}}/>
            </Stack>
        ) : (
            <Loading/>
        )}
        <Modal
            isVisible={permissionScreen}
            onBackdropPress={null}
            onBackButtonPress={null}
            swipeDirection={null}
            style={{margin: 0}}
        >
            <Background style={{justifyContent: 'center'}} refreshing={refreshing} onRefresh={onRefresh}>
                <View style={Styles.infoContainer}>
                    <Text style={Styles.subTitle}>NOTICE</Text>
                    <Text style={Styles.text}>This app requires push notification permissions to function properly</Text>
                </View>
                <View style={Styles.block}>
                    <ActionButton
                        text='Settings'
                        onPress={async () => Linking.openSettings()}
                    />
                </View>
            </Background>
        </Modal>
        { !permissionScreen && (
            <Modal
                isVisible={isMissingAttr}
                onBackdropPress={null}
                onBackButtonPress={null}
                swipeDirection={null}
                style={{margin: 0}}
            >
                <AccountEdit/>
            </Modal>
        )}
        </>
    );
};

const TowDriverLayout = () =>
{
    return(
        <AppProvider>
            <TowDriverContent/>
        </AppProvider>
    )
}
export default TowDriverLayout;