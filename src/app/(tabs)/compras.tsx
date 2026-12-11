import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { buildShoppingList, fmtWeight, groupBySection, type ShoppingPeriod } from '../../core/shopping';
import type { ShoppingLine } from '../../core/types';
import { parseNum } from '../../core/validation';
import { useAllFoods } from '../../data/selectors';
import { newId, useApp } from '../../data/store';
import { Button, C, Card, Chip, Empty, Field, H2, P, Row, Screen, Segmented } from '../../ui/kit';

export default function Compras() {
  const plan = useApp((s) => s.plan);
  const shop = useApp((s) => s.shopping);
  const update = useApp((s) => s.update);
  const foods = useAllFoods();
  const [editing, setEditing] = useState<{ key: string; mode: 'qty' | 'pantry'; text: string } | null>(null);
  const [newItem, setNewItem] = useState({ name: '', qty: '' });

  const foodsById = useMemo(() => Object.fromEntries(foods.map((f) => [f.id, f])), [foods]);
  const lines = useMemo(
    () => buildShoppingList({ plan, period: shop.period, pantry: shop.pantry, overrides: shop.overrides, removed: shop.removed, custom: shop.custom, foodsById }),
    [plan, shop, foodsById],
  );
  const visible = shop.hideCovered ? lines.filter((l) => l.toBuyG > 0) : lines;
  const groups = groupBySection(visible);
  const setShop = (fn: (s: typeof shop) => typeof shop) => update('shopping', fn);
  const hidden = lines.length - visible.length;

  const saveEdit = (l: ShoppingLine) => {
    if (!editing) return;
    const g = parseNum(editing.text);
    if (g == null || g < 0 || g > 100000) return;
    if (editing.mode === 'qty') setShop((s) => ({ ...s, overrides: { ...s.overrides, [l.key]: g } }));
    else setShop((s) => ({ ...s, pantry: { ...s.pantry, [l.key]: g } }));
    setEditing(null);
  };

  return (
    <Screen>
      <Segmented<ShoppingPeriod>
        value={shop.period}
        onChange={(period) => setShop((s) => ({ ...s, period, checked: [] }))}
        options={[
          { value: 'week', label: 'Semana (7 dias)' },
          { value: 'month28', label: 'Mês (28)' },
          { value: 'month30', label: 'Mês (30)' },
        ]}
      />
      {plan.length === 0 ? (
        <Card>
          <Empty emoji="🛒" text="Sua lista nasce do plano de refeições. Vá em Refeições → Sugestões e adicione opções ao plano." />
        </Card>
      ) : (
        <Card tone="primary">
          <P small>
            Quantidades em <Text style={{ fontWeight: '700' }}>peso de compra</Text> (cru/mercado), já convertidas a partir das porções prontas. Ex.: 150 g de arroz cozido ≈ 60 g de arroz cru.
          </P>
          <Row wrap gap={6}>
            <Chip label={shop.hideCovered ? '✓ Ocultar o que já tenho' : 'Ocultar o que já tenho'} on={shop.hideCovered} onPress={() => setShop((s) => ({ ...s, hideCovered: !s.hideCovered }))} />
            <Chip label="Desfazer edições" onPress={() => setShop((s) => ({ ...s, overrides: {}, removed: [], pantry: {}, checked: [] }))} />
          </Row>
          {hidden > 0 ? <P muted small>{hidden} item(ns) oculto(s) porque você já tem em casa.</P> : null}
        </Card>
      )}

      {groups.map((g) => (
        <Card key={g.section}>
          <H2>{g.section}</H2>
          {g.lines.map((l) => {
            const checked = shop.checked.includes(l.key);
            const isEditing = editing?.key === l.key;
            return (
              <View key={l.key} style={{ borderBottomWidth: 1, borderColor: C.line, paddingBottom: 8, gap: 6 }}>
                <Pressable
                  onPress={() => setShop((s) => ({ ...s, checked: checked ? s.checked.filter((x) => x !== l.key) : [...s.checked, l.key] }))}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked }}
                >
                  <Text style={{ fontSize: 22 }}>{checked ? '✅' : '⬜'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: C.ink, textDecorationLine: checked ? 'line-through' : 'none' }}>{l.name}</Text>
                    <P muted small>
                      {l.custom ? 'item avulso' : `consumo: ${fmtWeight(l.preparedG)} pronto`}
                      {l.pantryG > 0 ? ` · em casa: ${fmtWeight(l.pantryG)}` : ''}
                      {l.edited ? ' · editado' : ''}
                    </P>
                  </View>
                  <Text style={{ fontWeight: '800', color: l.toBuyG > 0 ? C.primary : C.green }}>{l.toBuyG > 0 ? l.displayQty : 'tenho ✔'}</Text>
                </Pressable>
                {isEditing ? (
                  <Row gap={8}>
                    <Field
                      label={editing.mode === 'qty' ? 'Quantidade a comprar (g)' : 'Quanto já tem em casa (g)'}
                      keyboardType="numeric"
                      value={editing.text}
                      onChangeText={(text) => setEditing({ ...editing, text })}
                      autoFocus
                    />
                    <Button small title="OK" onPress={() => saveEdit(l)} />
                    <Button small kind="ghost" title="✕" onPress={() => setEditing(null)} />
                  </Row>
                ) : (
                  <Row gap={6} wrap>
                    <Button small kind="soft" title="Tenho tudo" onPress={() => setShop((s) => ({ ...s, pantry: { ...s.pantry, [l.key]: l.purchaseG } }))} />
                    <Button small kind="soft" title="Tenho parte" onPress={() => setEditing({ key: l.key, mode: 'pantry', text: String(l.pantryG || '') })} />
                    <Button small kind="ghost" title="Editar" onPress={() => setEditing({ key: l.key, mode: 'qty', text: String(l.purchaseG) })} />
                    <Button small kind="ghost" title="Remover" onPress={() => setShop((s) => ({ ...s, removed: [...s.removed, l.key] }))} />
                  </Row>
                )}
              </View>
            );
          })}
        </Card>
      ))}

      <Card>
        <H2>Adicionar item avulso</H2>
        <Row gap={8} wrap>
          <Field label="Item" value={newItem.name} onChangeText={(name) => setNewItem((x) => ({ ...x, name }))} placeholder="Café, temperos…" />
          <Field label="Quantidade" suffix="g" keyboardType="numeric" value={newItem.qty} onChangeText={(qty) => setNewItem((x) => ({ ...x, qty }))} />
        </Row>
        <Button
          kind="soft"
          title="+ Adicionar"
          disabled={newItem.name.trim().length < 2 || !(parseNum(newItem.qty)! > 0)}
          onPress={() => {
            setShop((s) => ({ ...s, custom: [...s.custom, { key: `c-${newId()}`, name: newItem.name.trim(), grams: parseNum(newItem.qty)! }] }));
            setNewItem({ name: '', qty: '' });
          }}
        />
      </Card>

      {plan.length ? (
        <Card>
          <H2>Refeições no plano</H2>
          {plan.map((p, i) => (
            <Row key={`${p.slotId}-${p.option.id}`} style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <P small style={{ fontWeight: '700' }}>{p.slotLabel}</P>
                <P muted small>
                  {p.option.title} · {p.daysPerWeek}x/semana
                </P>
              </View>
              <Button small kind="ghost" title="Tirar" onPress={() => update('plan', (l) => l.filter((_, j) => j !== i))} />
            </Row>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
