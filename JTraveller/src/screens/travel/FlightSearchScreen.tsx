import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TravelStackParamList } from '../../navigation/TravelStack';

type Props = {
  navigation: NativeStackNavigationProp<TravelStackParamList, 'FlightSearch'>;
};

export const FlightSearchScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="航班搜索" navigation={navigation} />
);
