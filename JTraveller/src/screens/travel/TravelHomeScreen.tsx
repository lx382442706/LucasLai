import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TravelStackParamList } from '../../navigation/TravelStack';

type Props = {
  navigation: NativeStackNavigationProp<TravelStackParamList, 'TravelHome'>;
};

export const TravelHomeScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen
    title="出行工具"
    navigation={navigation}
    testButtons={[
      { label: '航班搜索', screen: 'FlightSearch', subtitle: '查询航班信息' },
      { label: '汇率换算', screen: 'Currency', subtitle: '实时汇率' },
      { label: '签证查询', screen: 'Visa', subtitle: '目的地签证要求' },
    ]}
  />
);
