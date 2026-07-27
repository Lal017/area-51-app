import Colors from "../../../constants/colors";
import { AdminStyles, Styles } from '../../../constants/styles';
import { handleListUsers } from "../../../services/userService";
import { useApp } from '../../../hooks/useApp';
import { Background, Tab } from "../../../components/components";
import { View, TextInput, TouchableOpacity } from "react-native";
import { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import { AntDesign, Entypo, Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";
import MaskedView from "@react-native-masked-view/masked-view";
import Animated from "react-native-reanimated";
import useShimmer from "../../../hooks/useShimmer";

const UserList = () =>
{
    const { client } = useApp();

    const [ users, setUsers ] = useState();
    const [ search, setSearch ] = useState();
    const [ refreshing, setRefreshing ] = useState();
    const [ statusFilter, setStatusFilter ] = useState('All');

    const shimmerStyle = useShimmer();

    const onRefresh = async () =>
    {
        setRefreshing(true);
        try {
            const getUsers = await handleListUsers(client);
            setUsers(getUsers);
        } catch (error) {
            console.error('refresh ERROR:', error);
            Toast.show({
                type: 'error',
                text1: 'Error refreshing users',
                position: 'bottom',
                bottomOffset: 90,
                onPress: () => Toast.hide()
            });
        }
        setRefreshing(false);
    };

    useEffect(() => {
        const fetchUsers = async () =>
        {
            try {
                const getUsers = await handleListUsers(client);
                setUsers(getUsers);
            } catch (error) {
                console.error('handleListUsers ERROR:', error);
                Toast.show({
                    type: 'error',
                    text1: 'Error fetching users',
                    position: 'bottom',
                    bottomOffset: 90,
                    onPress: () => Toast.hide()
                });
            }
        }

        fetchUsers();
    }, []);

    const pickerRef = useRef();

    return (
        <Background refreshing={refreshing} onRefresh={onRefresh} hasTab={false}>
            <View style={Styles.block}>
                <View style={Styles.inputWrapper}>
                    <Entypo name='magnifying-glass' size={20} color='black' style={Styles.inputIcon} />
                    <TextInput
                        placeholder="Search User"
                        placeholderTextColor={Colors.grayText}
                        style={Styles.input}
                        value={search}
                        onChangeText={setSearch}
                    />
                </View>
                <TouchableOpacity
                    style={AdminStyles.picker}
                    onPress={() => pickerRef.current.focus()}
                >
                    <LinearGradient
                    colors={[Colors.button, Colors.buttonShade]}
                    start={{ x: 0, y: 0}}
                    end={{ x: 0, y: 1}}
                    style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0}}
                    />
                    <Picker
                        ref={pickerRef}
                        selectedValue={statusFilter}
                        onValueChange={(itemvalue) => setStatusFilter(itemvalue)}
                    >
                        <Picker.Item label='All' value='All'/>
                        <Picker.Item label='Customers' value='Customers'/>
                        <Picker.Item label='TowDrivers' value='TowDrivers'/>
                    </Picker>
                </TouchableOpacity>
            </View>
            {users && users
                .sort((a, b) => {
                    const order = { 'Customers': 0, 'TowDrivers': 1};
                    return (order[a.access] ?? 2) - (order[b.access] ?? 2);
                })
                .filter(user => {
                    const query = search?.toLowerCase();
                    const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
                    const matchesSearch = !search || fullName.includes(query);
                    const matchesStatus = statusFilter === 'All' || user.access === statusFilter;
                    return matchesSearch && matchesStatus;
                })
                .map((user, index) => (
                <Tab
                    key={index}
                    text={`${user.firstName} ${user.lastName}`}
                    header={`${user.access.slice(0, -1)}`}
                    action={() => router.push({
                        params: { userParam: JSON.stringify(user) },
                        pathname: 'userView'
                    })}
                    leftIcon={
                        <MaskedView
                            style={[Styles.icon, {width: 30, height: 30}]}
                            maskElement={
                                <Ionicons
                                    name='person'
                                    size={30}
                                />
                            }
                        >
                            <View style={[{flex: 1},
                                user?.driverId === '1' ? {backgroundColor: Colors.error}
                                : user?.driverId === null ? {backgroundColor: Colors.accent}
                                : {backgroundColor: Colors.secondary}
                            ]}/>
                            { user?.driverId === '1' && (
                                <Animated.View
                                    style={[shimmerStyle, {
                                    position: 'absolute',
                                    top: 0, bottom: 0,
                                    width: '100%'
                                    }]}
                                >
                                    <LinearGradient
                                    colors={[Colors.accent, Colors.accent, Colors.accent]}
                                    style={{flex: 1}}
                                    start={{ x: 0, y: 0}}
                                    end={{ x: 1, y: 1}}
                                    />
                                </Animated.View>
                            )}
                        </MaskedView>
                    }
                    rightIcon={<AntDesign name='right' size={30} style={Styles.rightIcon}/>}
                />
            ))}
        </Background>
    );
};

export default UserList;