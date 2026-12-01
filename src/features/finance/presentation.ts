import type {Order, PaymentContext} from '../online/types';
import type {Summary} from './types';

export function feeSummaryState(summary:Summary):'review'|'clear'|'due' {
  if (!summary.coverageComplete || summary.outstanding == null || !/^\d+\.\d{2}$/.test(summary.outstanding)) return 'review';
  return /^0+\.00$/.test(summary.outstanding) ? 'clear' : 'due';
}

// A successful payment can be awaiting a receipt; neither state means all fees are paid.
export function orderPresentation(order:Order) {
  if (order.reviewRequired || order.state === 'REVIEW_REQUIRED') return {label:'Cần trung tâm kiểm tra',tone:'warning' as const};
  if (order.state === 'SUCCEEDED') return {label:order.receiptId ? 'Đã ghi nhận phiếu thu' : 'Đã xác nhận, chờ phiếu thu',tone:'success' as const};
  if (order.state === 'FAILED') return {label:'Không thành công',tone:'danger' as const};
  if (order.state === 'EXPIRED') return {label:'Hết hạn',tone:'info' as const};
  if (order.state === 'CREATED') return {label:'Đang khởi tạo',tone:'info' as const};
  if (order.state === 'PENDING') return {label:'Chưa hoàn tất',tone:'info' as const};
  return {label:'Cần kiểm tra trạng thái',tone:'warning' as const};
}

export function tuitionAction(context?:PaymentContext,stale=false) {
  if (stale || !context) return 'Xem chi tiết';
  if (context.action === 'RESUME') return 'Xem giao dịch đang chờ';
  if (context.action === 'SUPPORT') return 'Kiểm tra khoản học phí';
  return context.action === 'PAY' ? 'Thanh toán' : 'Xem chi tiết';
}
