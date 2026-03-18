import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation?: NativeStackNavigationProp<MainStackParamList, 'POIDetail'>;
  route?: { params: { poiId: string } };
};

export const POIDetailScreen: React.FC<Props> = ({ navigation, route }) => (
  <SkeletonScreen title={`POI 详情 (${route?.params?.poiId ?? '?'})`} navigation={navigation} />
);
