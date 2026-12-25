/**
 * SQL condition for posts the viewer may see. Use with posts aliased as `p` and a bound parameter $viewer.
 * Group posts follow the group: open groups are readable by everyone, private ones by members.
 */
export const VISIBLE_POST = `(
  p.author_id = $viewer
  OR (p.group_id IS NOT NULL AND (
    EXISTS (SELECT 1 FROM groups g WHERE g.id = p.group_id AND g.is_private = 0)
    OR EXISTS (SELECT 1 FROM group_members m WHERE m.group_id = p.group_id AND m.user_id = $viewer AND m.role <> 'requested')
  ))
  OR (p.group_id IS NULL AND (
    p.audience = 'public'
    OR (p.audience = 'friends' AND EXISTS (
      SELECT 1 FROM friendships f
      WHERE f.user_a = min(p.author_id, $viewer) AND f.user_b = max(p.author_id, $viewer) AND f.accepted_at IS NOT NULL
    ))
  ))
)`;

/** Active stories the viewer may see: their own and those of friends. Use with stories aliased as `s`, $viewer, and $now. */
export const VISIBLE_STORY = `
  s.expires_at > $now
  AND (s.author_id = $viewer OR s.author_id IN (SELECT friend_id FROM friends WHERE user_id = $viewer))
`;
