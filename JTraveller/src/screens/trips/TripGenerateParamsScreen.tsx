import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/MainStack';

type Props = {
  navigation?: NativeStackNavigationProp<MainStackParamList, 'TripGenerateParams'>;
  route?: { params?: { tripId?: string } };
};

export const TripGenerateParamsScreen: React.FC<Props> = ({ navigation, route }) => (
  <SkeletonScreen
    title="生成参数"
    navigation={navigation}
    testButtons={[{ label: '开始生成', screen: 'TripGenerating', params: { tripId: route?.params?.tripId || 'new' } }]}
  />
);
