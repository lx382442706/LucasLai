import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { TravelStackParamList } from '../../navigation/TravelStack';

type Props = {
  navigation: NativeStackNavigationProp<TravelStackParamList, 'Currency'>;
};

export const CurrencyScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen title="汇率换算" navigation={navigation} />
);
