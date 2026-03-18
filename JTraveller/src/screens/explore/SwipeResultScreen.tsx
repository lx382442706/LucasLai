import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'SwipeResult'>;
};

export const SwipeResultScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="决策汇总" navigation={navigation} />
);
