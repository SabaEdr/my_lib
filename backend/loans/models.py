from django.db import models
from django.utils import timezone
from books.models import Book
from members.models import Member


class Loan(models.Model):

    STATUS_CHOICES = [
        ('borrowed', 'Borrowed'),
        ('returned', 'Returned'),
    ]

    book = models.ForeignKey(
        Book,
        on_delete=models.CASCADE
    )

    member = models.ForeignKey(
        Member,
        on_delete=models.CASCADE
    )

    borrow_date = models.DateTimeField(
        auto_now_add=True
    )

    due_date = models.DateTimeField(
        null=True,
        blank=True
    )

    return_date = models.DateTimeField(
        null=True,
        blank=True
    )

    extension_count = models.PositiveIntegerField(
        default=0
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='borrowed'
    )

    def save(self, *args, **kwargs):

        # فقط هنگام ایجاد Loan جدید
        if self._state.adding and not self.due_date:
            self.due_date = timezone.now() + timezone.timedelta(days=14)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.book.title} - {self.member.name}"