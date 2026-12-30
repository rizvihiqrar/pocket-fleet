import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Body, Button, Card, Chip, Field, Title } from '../components/ui';
import { useLibrary } from '../storage/LibraryContext';
import { RULE_FIELDS, newAuto, newManual, validName, type Rule, type RuleField } from '../lib/collections';
import { CONDITIONS, LINES, VEHICLE_TYPES } from '../lib/library';
import type { Nav } from '../nav';

const ENUMS: Partial<Record<RuleField, { key: string; label: string }[]>> = { line: LINES, vehicleType: VEHICLE_TYPES, condition: CONDITIONS };

export function CollectionFormScreen({ nav, editId, preset }: { nav: Nav; editId?: string; preset?: { name: string; rules: Rule[] } }) {
  const { collections, saveCollection } = useLibrary();
  const existing = collections.find((c) => c.id === editId);
  const [name, setName] = useState(existing?.name ?? preset?.name ?? '');
  const [kind, setKind] = useState<'manual' | 'auto'>(existing?.kind ?? (preset ? 'auto' : 'manual'));
  const [rules, setRules] = useState<Rule[]>(existing?.rules ?? preset?.rules ?? [{ field: 'colour', op: 'is', value: '', value2: '' }]);
  const [match, setMatch] = useState<'all' | 'any'>(existing?.match ?? 'all');
  const [err, setErr] = useState('');

  const setRule = (i: number, patch: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const changeField = (i: number, field: RuleField) => setRule(i, { field, op: RULE_FIELDS.find((f) => f.key === field)!.ops[0], value: '', value2: '' });

  const save = async () => {
    const e = validName(name, collections, existing?.id);
    if (e) { setErr(e); return; }
    if (kind === 'auto') {
      const good = rules.filter((r) => r.value.trim() && (r.op !== 'between' || (r.value2 ?? '').trim()));
      if (!good.length) { setErr('Add at least one rule with a value.'); return; }
      const col = existing ? { ...existing, name: name.trim(), kind: 'auto' as const, rules: good, carIds: [], match } : newAuto(name, good, match);
      await saveCollection(col);
      nav.back();
      if (!existing) nav.go({ name: 'collection', id: col.id });
      return;
    }
    const col = existing ? { ...existing, name: name.trim(), kind: 'manual' as const, rules: [], match: 'all' as const } : newManual(name);
    await saveCollection(col);
    nav.back();
    if (!existing) nav.go({ name: 'collection', id: col.id });
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Title>{existing ? 'Edit Collection' : 'New Collection'}</Title>
      <Field label="Collection Name" value={name} onChangeText={setName} placeholder="Japanese Cars" testID="col-name" />
      {!existing ? (
        <View>
          <Body dim style={{ marginBottom: 6 }}>Type</Body>
          <View style={{ flexDirection: 'row' }}>
            <Chip label="Manual" selected={kind === 'manual'} onPress={() => setKind('manual')} testID="kind-manual" />
            <Chip label="Automatic" selected={kind === 'auto'} onPress={() => setKind('auto')} testID="kind-auto" />
          </View>
          <Body dim style={{ marginTop: 6 }}>{kind === 'manual' ? 'You choose which cars go in.' : 'Cars that match your rules join by themselves, now and later.'}</Body>
        </View>
      ) : null}

      {kind === 'auto' ? (
        <>
          <Title level={2}>Rules</Title>
          <Body dim>Cars join when they match:</Body>
          <View style={{ flexDirection: 'row' }}>
            <Chip label="All Rules" selected={match === 'all'} onPress={() => setMatch('all')} testID="match-all" />
            <Chip label="Any Rule" selected={match === 'any'} onPress={() => setMatch('any')} testID="match-any" />
          </View>
          {rules.map((r, i) => {
            const def = RULE_FIELDS.find((f) => f.key === r.field)!;
            const enumList = ENUMS[r.field];
            return (
              <Card key={i} style={{ gap: 6 }}>
                <Body dim>{`Rule ${i + 1}`}</Body>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
                  {RULE_FIELDS.map((f) => <Chip key={f.key} label={f.label} selected={r.field === f.key} onPress={() => changeField(i, f.key)} testID={`rule-${i}-${f.key}`} />)}
                </View>
                {def.ops.length > 1 ? (
                  <View style={{ flexDirection: 'row' }}>
                    <Chip label="Is" selected={r.op === 'is'} onPress={() => setRule(i, { op: 'is', value2: '' })} />
                    <Chip label="Between" selected={r.op === 'between'} onPress={() => setRule(i, { op: 'between' })} testID={`rule-${i}-between`} />
                  </View>
                ) : null}
                {enumList ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
                    {enumList.map((o) => <Chip key={o.key} label={o.label} selected={r.value === o.key} onPress={() => setRule(i, { value: o.key })} />)}
                  </View>
                ) : (
                  <>
                    <Field label={r.op === 'between' ? 'From' : r.op === 'contains' ? 'Contains' : 'Is'} value={r.value} onChangeText={(v) => setRule(i, { value: v })} testID={`rule-${i}-value`} />
                    {r.op === 'between' ? <Field label="To" value={r.value2 ?? ''} onChangeText={(v) => setRule(i, { value2: v })} testID={`rule-${i}-value2`} /> : null}
                  </>
                )}
                {rules.length > 1 ? <Button label={`Remove Rule ${i + 1}`} kind="secondary" onPress={() => setRules((rs) => rs.filter((_, j) => j !== i))} /> : null}
              </Card>
            );
          })}
          <Button label="Add Another Rule" kind="secondary" onPress={() => setRules((rs) => [...rs, { field: 'make', op: 'is', value: '', value2: '' }])} testID="add-rule" />
        </>
      ) : null}

      {err ? <Body accessibilityLiveRegion="assertive">{err}</Body> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label={existing ? 'Save' : 'Create Collection'} onPress={save} testID="save-collection" />
        <Button label="Cancel" kind="secondary" onPress={nav.back} />
      </View>
    </ScrollView>
  );
}
