import LottieView from 'lottie-react-native';
import MapView, { PROVIDER_GOOGLE, Marker } from 'react-native-maps';
import Colors from '../../constants/colors';
import { onUpdateTowRequest } from '../../src/graphql/subscriptions';
import { getTowRequest } from '../../src/graphql/queries';
import { Styles, TowStyles } from '../../constants/styles';
import { useApp } from "../../hooks/useApp";
import { Background, Tab } from "../../components/components";
import { callUser, formatTime, getArrivalTime } from '../../utils/utils';
import { handleSendAdminNotif } from '../../services/notificationService';
import { handleUpdateTowRequestStatus, handleGetTowRequest } from '../../services/towService';
import { View, Text, TouchableOpacity, Alert} from 'react-native';
import { useEffect, useState } from "react";
import { router } from 'expo-router';
import { MaterialCommunityIcons, Entypo, Ionicons, FontAwesome } from '@expo/vector-icons';

const TowStatus = () =>
{
    const { client, userId, towRequest, setTowRequest } = useApp();
    
    const [ driverLocation, setDriverLocation ] = useState();
    const [ estimatedArrivalTime, setEstimatedArrivalTime ] = useState();
    const [ estimatedTravelTime, setEstimatedTravelTime ] = useState();
    const [ estimatedTimeLeft, setEstimatedTimeLeft ] = useState();
    // const [ locationClient, setLocationClient ] = useState();

    // sets fallback vehicle values incase customer deleted the vehicle
    const vehicle = towRequest?.vehicle ?? (towRequest?.vehicleYear && {
        year: towRequest.vehicleYear,
        make: towRequest?.vehicleMake,
        model: towRequest?.vehicleModel,
        color: towRequest?.vehicleColor,
        plate: towRequest?.vehiclePlate,
        vin: towRequest?.vehicleVin
    });

    // returns the drivers location
    const getDriverPosition = async (driverId) =>
    {
        const result = await client.graphql({
            query: getTowRequest,
            variables: {
                id: towRequest.id
            }
        });

        if (result.errors) throw new Error(result.errors[0].message);
        return [result.data.getTowRequest.driverLongitude, result.data.getTowRequest.driverLatitude];
    };

    // calculates the remaining time left until the driver arrives
    const getTimeLeft = (acceptedAt, waitTime) =>
    {
        const timeAccepted = new Date(acceptedAt);
        const currentTime = new Date();

        const arrivalTime = new Date(timeAccepted.getTime() + waitTime * 1000);
        const remainingMs = arrivalTime - currentTime;

        const remainingMin = Math.max(Math.ceil(remainingMs / 60000), 0);
        let timeLeft;

        if (remainingMin <= 60) timeLeft = `${remainingMin} min`;
        else {
            const hours = remainingMin / 60;
            const minutes = remainingMin % 60;

            timeLeft = `${Math.floor(hours)} hr ${minutes} min`;
        }

        return {
            timeLeft: timeLeft,
            arrivalTime: formatTime(arrivalTime)
        };
    };

    // if no tow request, go back to home page
    useEffect(() => {
        if (towRequest === undefined) { router.replace('(tabs)'); }
    }, [towRequest]);

    // initializes the page
    useEffect(() => {
        const initializeRequest = async () =>
        {
            try {
                // set tow request
                const getTowRequest = await handleGetTowRequest(client, userId);
                setTowRequest(getTowRequest);

                // set Location Client
                // const getLocationClient = await create();
                // setLocationClient(getLocationClient);

                // set initial driver location
                const position = await getDriverPosition(getTowRequest?.driverId);
                setDriverLocation(position);
            
                // set estimated wait time and arrival time
                const { travelTime } = getArrivalTime(getTowRequest?.waitTime);
                setEstimatedTravelTime(travelTime);
                const { timeLeft, arrivalTime } = getTimeLeft(getTowRequest?.acceptedAt, getTowRequest?.waitTime);
                setEstimatedTimeLeft(timeLeft);
                setEstimatedArrivalTime(arrivalTime);
            } catch (error) {
                console.log('error initializing', error);
            }
        }

        initializeRequest();

    } ,[]);

    // gets the location of the driver once the tow request is accepted
    useEffect(() => {
        if (!towRequest?.id) return;

        const sub = client.graphql({
            query: onUpdateTowRequest,
            variables: {
                filter: {
                    id: { eq: towRequest.id }
                }
            }
        }).subscribe({
            next: ({ data }) => {

                setDriverLocation([data.onUpdateTowRequest.driverLongitude, data.onUpdateTowRequest.driverLatitude]);

                // get remaining time left
                const { timeLeft } = getTimeLeft(data.onUpdateTowRequest?.acceptedAt, data.onUpdateTowRequest?.waitTime);
                setEstimatedTimeLeft(timeLeft);

                console.log('Time left:', timeLeft);
                /* get drivers last position
                const position = await getDriverPosition(towRequest?.driverId);
                setDriverLocation(position.Position);
                */
            },
            error: (err) => console.error('Subscription error:', err)
        });

        return () => sub.unsubscribe();
    }, [towRequest?.id]);

    return (
        <Background>
            { towRequest?.status === 'REQUESTED' ? (
                <>
                <View style={Styles.infoContainer}>
                    <View style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        columnGap: 10
                    }}>
                        <Text style={Styles.headerTitle}>Tow Request</Text>
                        <LottieView
                            source={require('../../assets/animations/gear.json')}
                            loop
                            autoPlay
                            style={{width: 50, height: 50}}
                        />
                    </View>
                    <Text style={Styles.tabHeader}>Your request has been sent! We'll notify you when a driver is on route!</Text>
                </View>
                <View style={[Styles.block, {alignItems: 'center'}]}>
                    <View style={{
                        height: 150,
                        overflow: 'hidden',
                        justifyContent: 'center',
                        alignItems: 'center'
                    }}>
                        <LottieView
                            source={require('../../assets/animations/paperAirplane.json')}
                            loop
                            autoPlay
                            style={{width: 250, height: 250}}
                        />
                    </View>
                </View>
                <View style={Styles.block}>
                    <View style={Styles.infoContainer}>
                        <Text style={Styles.headerTitle}>Request Details</Text>
                    </View>
                    <Tab
                        header={`${vehicle.year}`}
                        text={`${vehicle.make} ${vehicle.model}`}
                        leftIcon={<Ionicons name='car-sport' size={30} style={Styles.icon}/>}
                        style={{height: 'none'}}
                    />
                    <Tab
                        header='Vehicle Color'
                        text={`${vehicle.color}`}
                        leftIcon={<FontAwesome name='paint-brush' size={30} style={Styles.icon}/>}
                        style={{height: 'none'}}
                    />
                    { towRequest?.notes && (
                        <View style={Styles.infoContainer}>
                            <Text style={Styles.tabHeader}>Request Note</Text>
                            <Text style={Styles.text}>{towRequest.notes}</Text>
                        </View>
                    )}
                </View>
                <View style={Styles.block}>
                    <TouchableOpacity
                        style={[Styles.actionButton, {backgroundColor: 'rgba(0,0,0,0.25)', elevation: 0, alignSelf: 'center', borderWidth: 1, borderColor: 'red'}]}
                        onPress={() => Alert.alert(
                            'Cancellation',
                            'Are you sure you want to cancel your tow request?',
                            [
                                { text: 'No' },
                                {
                                    text: 'Yes',
                                    onPress: async () => {
                                        await handleSendAdminNotif('Tow Request Cancelled', 'Customer has cancelled the tow request');
                                        await handleUpdateTowRequestStatus({client, towId: towRequest.id, userId, status: 'CANCELLED', setTowRequest});
                                        Alert.alert(
                                            'Cancelled',
                                            'Your tow request has been cancelled',
                                            [{ text: 'OK' }]
                                        );
                                        setTowRequest(undefined);
                                        router.replace('(tabs)');
                                    }
                                }
                            ]
                        )}
                    >
                        <Text style={[Styles.actionText, {color: 'red'}]}>Cancel Request</Text>
                    </TouchableOpacity>
                </View>
                </>
            ) : towRequest?.status === 'IN_PROGRESS' ? (
                <>
                { driverLocation && driverLocation[0] != null && driverLocation[1] != null && (
                    <MapView
                        provider={PROVIDER_GOOGLE}
                        style={{width: '100%', height: '100%'}}
                        showsUserLocation={true}
                        zoomControlEnabled={true}
                        zoomControlPosition={{ x: 0, y: 0}}
                        loadingEnabled={true}
                        showsCompass={false}
                        region={{
                            latitude: driverLocation[1],
                            longitude: driverLocation[0],
                            latitudeDelta: 0.01,
                            longitudeDelta: 0.01
                        }}
                    >
                        { driverLocation && (
                        <Marker
                            title='Driver Location'
                            description='This is where the driver currently is'
                            coordinate={{ latitude: driverLocation[1], longitude: driverLocation[0]}}
                            anchor={{ x: 0.5, y: 0.5}}
                        >
                            <View
                                style={{
                                    backgroundColor: Colors.secondary,
                                    borderRadius: 50,
                                    width: 38,
                                    height: 38,
                                    justifyContent: 'center',
                                    alignItems: 'center'
                                }}
                            >
                                <MaterialCommunityIcons
                                    name='tow-truck'
                                    color='white'
                                    size={25}
                                />
                            </View>
                        </Marker>
                        )}
                    </MapView>
                )}
                <View
                    style={[
                        TowStyles.secondaryContainer,
                        {
                            position: 'absolute',
                            flexDirection: 'row',
                            bottom: 0,
                            padding: 15,
                            paddingBottom: 30,
                            borderTopLeftRadius: 15,
                            borderTopRightRadius: 15,
                            backgroundColor: Colors.backgroundShade
                        }
                    ]}
                >
                    <TouchableOpacity
                        style={TowStyles.iconContainer}
                        onPress={() => callUser(towRequest?.user?.phone)}
                    >
                        <Entypo
                            name='phone'
                            size={40}
                            color='white'
                        />
                    </TouchableOpacity>
                    <View style={TowStyles.lowerTextContainer}>
                        <Text style={[estimatedTimeLeft === `0 min` ? [Styles.text, {fontWeight: 'bold'}] : Styles.subTitle, {textAlign: 'center'}]}>{estimatedTimeLeft === `0 min` ? 'Driver is running late...' : estimatedTimeLeft}</Text>
                        <Text style={Styles.text}>{estimatedTravelTime} | {estimatedArrivalTime}</Text>
                    </View>
                    <TouchableOpacity
                        style={TowStyles.iconContainer}
                        onPress={() => {
                            Alert.alert(
                                'Request Completed',
                                'Would you like to mark the tow request as completed?',
                                [
                                    { text: 'No' },
                                    {
                                        text: 'Yes',
                                        onPress: async () => {
                                            await handleUpdateTowRequestStatus({client, towId: towRequest.id, userId, status: 'COMPLETED', setTowRequest});
                                            if (router.canDismiss()) router.dismissAll();
                                            router.replace('/');
                                        }
                                    }
                                ]
                            )
                        }}
                    >
                        <Entypo
                            name='check'
                            size={40}
                            color={Colors.primary}
                        />
                    </TouchableOpacity>
                </View>
                </>
            ) : null }
        </Background>
    );
};

export default TowStatus;