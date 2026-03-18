import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'CardSwipe'>;
};

export const CardSwipeScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen
    title="卡片滑动"
    navigation={navigation}
    testButtons={[{ label: '决策汇总', screen: 'SwipeResult' }]}
  />
);
