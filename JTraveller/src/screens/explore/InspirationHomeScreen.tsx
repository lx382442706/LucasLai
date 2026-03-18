import React from 'react';
import { SkeletonScreen } from '../../components/screens/SkeletonScreen';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ExploreStackParamList } from '../../navigation/ExploreStack';

type Props = {
  navigation: NativeStackNavigationProp<ExploreStackParamList, 'InspirationHome'>;
};

export const InspirationHomeScreen: React.FC<Props> = ({ navigation }) => (
  <SkeletonScreen
    title="灵感主页"
    navigation={navigation}
    testButtons={[
      { label: '导入灵感', screen: 'ImportInspiration' },
      { label: '我的灵感', screen: 'MyInspirations' },
      { label: '城市筛选', screen: 'CityFilter' },
      { label: '卡片滑动', screen: 'CardSwipe' },
    ]}
  />
);
