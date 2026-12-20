<!--
	One line on what a squad is, for the top of the raid lobby's squad section. A squad exists in
	the raid only; the friends list and the squad panel right below already show the rest (who is
	online, how to invite, how the join link works), and the referral link has its own card on the
	profile, so none of that is repeated here.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages.js';
	import { SQUAD_SIZE } from '#lib/services/squad.js';
	import IconUsers from '~icons/lucide/users';
</script>

<p
	dir="auto"
	class="flex items-start gap-2 rounded-xl bg-black/20 px-2.5 py-1.5 text-xs leading-snug font-semibold"
>
	<IconUsers class="mt-0.5 size-3.5 shrink-0 text-[#22c3b0]" aria-hidden="true" />
	{m.squad_intro({ max: SQUAD_SIZE })}
</p>
