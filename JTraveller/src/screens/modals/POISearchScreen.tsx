import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation?: NativeStackNavigationProp<MainStackParamList, 'POISearch'>;
  route?: { params?: { tripId?: string } };
};

export const POISearchScreen: React.FC<Props> = ({ navigation, route }) => (
  <SkeletonScreen
    title={`搜索 POI${route?.params?.tripId ? ` (行程: ${route.params.tripId})` : ''}`}
    navigation={navigation}
  />
);
