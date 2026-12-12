export type RecentItemType = 'recentEvent' | 'notification';

export interface RecentItem {
	type: RecentItemType;
	content: any;
	id: number;
}
