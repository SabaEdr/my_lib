
from django.utils import timezone
from rest_framework import serializers

from .models import Loan


FINE_PER_DAY = 5000


class LoanSerializer(serializers.ModelSerializer):

    book_title = serializers.CharField(
        source='book.title',
        read_only=True
    )

    member_name = serializers.CharField(
        source='member.name',
        read_only=True
    )

    days_overdue = serializers.SerializerMethodField()

    fine = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            'id',
            'book',
            'book_title',
            'member',
            'member_name',
            'borrow_date',
            'due_date',
            'return_date',
            'extension_count',
            'status',
            'days_overdue',
            'fine',
        ]

    def get_days_overdue(self, obj):
        if not obj.due_date:
            return 0

        if obj.status == 'returned':
            end_date = obj.return_date
        else:
            end_date = timezone.now()

        if not end_date:
            return 0

        difference = end_date - obj.due_date

        days = difference.total_seconds() / 86400

        return max(0, int(days))

    def get_fine(self, obj):
        days_overdue = self.get_days_overdue(obj)

        return days_overdue * FINE_PER_DAY

