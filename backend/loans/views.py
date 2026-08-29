
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from .models import Loan
from .serializers import LoanSerializer
from accounts.permissions import IsLibrarianOrAdmin


# جریمه روزانه
FINE_PER_DAY = 5000

# مدت هر تمدید
EXTENSION_DAYS = 14


class LoanViewSet(viewsets.ModelViewSet):
    queryset = Loan.objects.all()
    serializer_class = LoanSerializer

    # =========================
    # Permissions
    # =========================

    def get_permissions(self):
        if self.action in [
            'create',
            'update',
            'partial_update',
            'destroy',
            'return_book',
            'extend',
        ]:
            permission_classes = [IsLibrarianOrAdmin]
        else:
            permission_classes = [IsAuthenticated]

        return [permission() for permission in permission_classes]

    # =========================
    # Create Loan
    # =========================

    def perform_create(self, serializer):
        book = serializer.validated_data['book']

        if book.quantity <= 0:
            raise ValidationError({
                'book': 'This book is not available.'
            })

        book.quantity -= 1
        book.save()

        serializer.save()

    # =========================
    # Return Book
    # =========================

    @action(detail=True, methods=['post'])
    def return_book(self, request, pk=None):
        loan = self.get_object()

        if loan.status == 'returned':
            return Response(
                {
                    'detail':
                    'This book has already been returned.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # محاسبه جریمه قبل از Return
        days_overdue = self.get_days_overdue(loan)
        fine = days_overdue * FINE_PER_DAY

        loan.status = 'returned'
        loan.return_date = timezone.now()
        loan.save()

        # افزایش موجودی کتاب
        book = loan.book
        book.quantity += 1
        book.save()

        data = LoanSerializer(loan).data

        # اطلاعات جریمه را به Response اضافه می‌کنیم
        data['days_overdue'] = days_overdue
        data['fine'] = fine
        data['fine_per_day'] = FINE_PER_DAY

        return Response(
            data,
            status=status.HTTP_200_OK
        )

    # =========================
    # Extend Book
    # =========================

    @action(detail=True, methods=['post'])
    def extend(self, request, pk=None):
        loan = self.get_object()

        # فقط Loanهای Borrowed قابل تمدید هستند
        if loan.status != 'borrowed':
            return Response(
                {
                    'detail':
                    'Only borrowed books can be extended.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # اگر Overdue شده باشد، تمدید ممنوع
        if self.is_overdue(loan):
            days_overdue = self.get_days_overdue(loan)
            fine = days_overdue * FINE_PER_DAY

            return Response(
                {
                    'detail':
                    'This book is overdue and cannot be extended.',
                    'days_overdue': days_overdue,
                    'fine': fine,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # اطمینان از وجود Due Date
        if not loan.due_date:
            loan.due_date = (
                loan.borrow_date +
                timezone.timedelta(days=EXTENSION_DAYS)
            )

        # تمدید ۱۴ روز
        loan.due_date = (
            loan.due_date +
            timezone.timedelta(days=EXTENSION_DAYS)
        )

        # افزایش تعداد تمدید
        loan.extension_count += 1

        loan.save()

        data = LoanSerializer(loan).data

        data['extension_days'] = EXTENSION_DAYS
        data['extension_count'] = loan.extension_count
        data['message'] = (
            'Book extended successfully.'
        )

        return Response(
            data,
            status=status.HTTP_200_OK
        )

    # =========================
    # Overdue Check
    # =========================

    def is_overdue(self, loan):
        if loan.status != 'borrowed':
            return False

        if not loan.due_date:
            return False

        return timezone.now() > loan.due_date

    # =========================
    # Days Overdue
    # =========================

    def get_days_overdue(self, loan):
        if not loan.due_date:
            return 0

        if loan.status == 'returned':
            end_date = loan.return_date
        else:
            end_date = timezone.now()

        if not end_date:
            return 0

        difference = (
            end_date - loan.due_date
        )

        days = difference.total_seconds() / 86400

        return max(
            0,
            int(days)
        )

