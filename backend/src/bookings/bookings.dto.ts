export class CreateBookingDto {
  ltNumber: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  reason: string;
  clubName: string;
  avSupport: string; // 'yes' or 'no'
  facultyMentorEmail: string;
  pdf?: string;
}

export class ReviewBookingDto {
  id: number;
  action: string; // 'approve' or 'reject'
}
