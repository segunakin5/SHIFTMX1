import { useAppContext } from '../contexts/AppContext';
import { CURRENT_USER_ID } from '../../constants';

export default function NotificationsPage() {
  const { notifications, markNotificationAsRead } = useAppContext();
  const myNotifications = notifications.filter(n => n.recipientId === CURRENT_USER_ID);

  return (
    <div className="max-w-2xl mx-auto space-y-3">
      {myNotifications.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <i className="fa-solid fa-check-circle text-4xl text-emerald-100 mb-4"></i>
          <h3 className="text-lg font-bold text-slate-800">No Alerts</h3>
          <p className="text-slate-400 text-sm mt-1">You are all caught up with your notifications.</p>
        </div>
      ) : (
        myNotifications.map(n => (
          <div
            key={n.id}
            onClick={() => markNotificationAsRead(n.id)}
            className={`p-5 rounded-2xl border transition-all cursor-pointer group flex gap-5 ${
              n.read
                ? 'bg-slate-50 border-slate-100 opacity-60'
                : 'bg-white border-indigo-200 shadow-lg shadow-indigo-100/50'
            }`}
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              n.read
                ? 'bg-slate-100 text-slate-400'
                : n.type === 'RTO_UPDATE' ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white'
            }`}>
              <i className={`fa-solid ${
                n.type === 'TRADE_PROPOSAL' ? 'fa-shuffle' :
                n.type === 'RTO_UPDATE' ? 'fa-calendar-day' : 'fa-envelope-open-text'
              } text-lg`}></i>
            </div>
            <div className="flex-1">
              <p className={`text-[10px] font-black uppercase mb-1 tracking-widest ${n.read ? 'text-slate-400' : 'text-indigo-600'}`}>{n.title}</p>
              <p className="text-sm text-slate-800 font-bold leading-tight group-hover:text-indigo-600 transition-colors">{n.message}</p>
              <p className="text-[9px] text-slate-400 mt-3 uppercase font-black tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-clock opacity-50"></i>
                {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            {!n.read && <div className="w-3 h-3 rounded-full bg-indigo-600 self-center ring-4 ring-indigo-50"></div>}
          </div>
        ))
      )}
    </div>
  );
}
