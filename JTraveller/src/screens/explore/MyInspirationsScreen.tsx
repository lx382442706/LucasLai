import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'MyInspirations'>;
};

export const MyInspirationsScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="我的灵感" navigation={navigation} />
);
