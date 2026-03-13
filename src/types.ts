export type UserRole = 'admin' | 'customer';

export interface UserProfile {
  uid: string;
  email?: string;
  phoneNumber?: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  createdAt: any;
}

export type ProductType = 'pdf' | 'video';

export interface Product {
  id: string;
  title: string;
  description: string;
  type: ProductType;
  fileUrl?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  price: number;
  isApproved: boolean;
  createdAt: any;
}

export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface Order {
  id: string;
  userId: string;
  productId: string;
  status: OrderStatus;
  userEmail: string;
  productTitle: string;
  createdAt: any;
  approvedAt?: any;
}
