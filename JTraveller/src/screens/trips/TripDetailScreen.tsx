import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'TripDetail'>;
  route?: { params: { tripId: string } };
};

export const TripDetailScreen: React.FC<Props> = ({ navigation, route }) => (
  <SkeletonScreen
    title={`行程详情 (${route?.params?.tripId ?? '?'})`}
    navigation={navigation}
    testButtons={[
      { label: 'POI 详情', screen: 'POIDetail', params: { poiId: 'mock-poi-1' } },
      { label: '搜索 POI', screen: 'POISearch', params: { tripId: route?.params?.tripId ?? '' } },
    ]}
  />
);
