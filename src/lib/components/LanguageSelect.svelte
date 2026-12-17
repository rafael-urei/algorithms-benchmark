<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.js';
	import { LANGUAGES, getLanguage, type LangId } from '#lib/languages.js';

	let {
		value,
		onchange,
		class: className = 'w-40'
	}: { value: LangId; onchange: (lang: LangId) => void; class?: string } = $props();
</script>

<Select.Root type="single" {value} onValueChange={(v) => onchange(v as LangId)}>
	<Select.Trigger class={className} aria-label="Language">{getLanguage(value).label}</Select.Trigger>
	<Select.Content>
		<Select.Group>
			<Select.Label>Runs in your browser</Select.Label>
			{#each LANGUAGES.filter((l) => l.runtime === 'browser') as lang (lang.id)}
				<Select.Item value={lang.id} label={lang.label} />
			{/each}
		</Select.Group>
		<Select.Separator />
		<Select.Group>
			<Select.Label>Compiled online</Select.Label>
			{#each LANGUAGES.filter((l) => l.runtime === 'remote') as lang (lang.id)}
				<Select.Item value={lang.id} label={lang.label} />
			{/each}
		</Select.Group>
	</Select.Content>
</Select.Root>
