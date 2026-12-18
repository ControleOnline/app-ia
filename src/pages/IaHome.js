import React from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {useStore} from '@store';
import AppMenuGrid from '@controleonline/ui-layout/src/react/components/AppMenuGrid';

/**
 * Home of app-ia: the runtime menu grid of the IA app type (menus come from
 * api-ia `menus-people` for appType=IA). The agents screen arrives with
 * ui-agents (api-community#568).
 */
export default function IaHome({navigation}) {
  const {menus} = useStore('theme').getters;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppMenuGrid appearance="soft" menus={menus} navigation={navigation} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {flexGrow: 1, padding: 16},
});
