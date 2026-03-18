import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TripsStackParamList } from '../../navigation/TripsStack';

type Props = {
  navigation: NativeStackNavigationProp<TripsStackParamList, 'TripList'>;
};

/** 获取 MainStack 的 navigation（Tab 的父级），用于跳转 TripDetail 等 */
const getMainStackNav = (nav: Props['navigation']) => nav.getParent()?.getParent();

export const TripListScreen: React.FC<Props> = ({ navigation }) => {
  const mainStackNav = getMainStackNav(navigation);
  const nav = mainStackNav
    ? {
        navigate: (screen: string, params?: object) => mainStackNav?.navigate(screen, params),
      }
    : navigation;
  return (
    <SkeletonScreen
      title="我的行程"
      navigation={nav}
      testButtons={[
        { label: '行程详情', screen: 'TripDetail', params: { tripId: 'mock-1' } },
        { label: '生成行程', screen: 'TripGenerateParams' },
      ]}
    />
  );
};
