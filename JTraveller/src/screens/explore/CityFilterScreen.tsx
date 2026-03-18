import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'CityFilter'>;
};

export const CityFilterScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="城市筛选" navigation={navigation} />
);
