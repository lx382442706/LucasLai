import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'ImportInspiration'>;
};

export const ImportInspirationScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="导入灵感" navigation={navigation} />
);
