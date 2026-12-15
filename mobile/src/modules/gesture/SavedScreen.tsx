import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api, colors, GlassCard, Screen, spacing, type, useSession } from '../../core';
import { MOCK_FEED_ITEMS } from '../../core/mock/media';

export const SavedScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { mockMode } = useSession();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (mockMode) {
      setItems(MOCK_FEED_ITEMS.slice(0, 3).map((x) => ({
        id: x.post.id,
        caption: x.post.caption,
        handle: x.author.handle,
      })));
      return;
    }
    api.get('/me/saved').then((r) => setItems(r.items ?? [])).catch(() => undefined);
  }, [mockMode]);

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={type.body}>← Back</Text>
        </TouchableOpacity>
        <Text style={type.title}>Saved Clips</Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(x) => x.id}
        renderItem={({ item }) => (
          <GlassCard style={{ marginBottom: spacing.sm }}>
            <Text style={type.subtitle}>@{item.handle}</Text>
            <Text style={[type.body, { color: colors.textDim, marginTop: 4 }]}>
              {item.caption}
            </Text>
          </GlassCard>
        )}
        ListEmptyComponent={<Text style={type.caption}>No saved clips yet.</Text>}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
});
